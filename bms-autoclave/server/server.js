const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'bms_default_secret';

app.use(cors());
app.use(express.json());

const fs = require('fs');
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new sqlite3.Database(path.join(dataDir, 'bms.db'));

function initDB() {
  db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      firstName TEXT,
      lastName TEXT,
      role TEXT DEFAULT 'student',
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER,
      scenarioId TEXT,
      startTime DATETIME DEFAULT CURRENT_TIMESTAMP,
      endTime DATETIME,
      status TEXT DEFAULT 'active',
      score INTEGER,
      diagnosisCorrect BOOLEAN,
      stepsTaken TEXT,
      FOREIGN KEY (userId) REFERENCES users(id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER,
      moduleId TEXT,
      completed BOOLEAN DEFAULT FALSE,
      score INTEGER,
      completedAt DATETIME,
      FOREIGN KEY (userId) REFERENCES users(id)
    )`);

    const adminHash = bcrypt.hashSync('admin123', 10);
    db.run(`INSERT OR IGNORE INTO users (email, password, firstName, lastName, role) 
            VALUES ('admin@bms.com', ?, 'Admin', 'BMS', 'admin')`, [adminHash]);
  });
}

initDB();

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token manquant' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Token invalide' });
  }
}

function adminMiddleware(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Acces refuse' });
  }
  next();
}

app.post('/api/auth/register', async (req, res) => {
  const { email, password, firstName, lastName } = req.body;
  const hash = await bcrypt.hash(password, 10);

  db.run(`INSERT INTO users (email, password, firstName, lastName) VALUES (?, ?, ?, ?)`,
    [email, hash, firstName, lastName],
    function(err) {
      if (err) return res.status(400).json({ error: 'Email deja utilise' });
      const token = jwt.sign({ id: this.lastID, email, role: 'student' }, JWT_SECRET, { expiresIn: '24h' });
      res.json({ token, user: { id: this.lastID, email, firstName, lastName, role: 'student' } });
    }
  );
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;

  db.get(`SELECT * FROM users WHERE email = ?`, [email], async (err, user) => {
    if (err || !user) return res.status(401).json({ error: 'Identifiants invalides' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Identifiants invalides' });

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ 
      token, 
      user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role } 
    });
  });
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  db.get(`SELECT id, email, firstName, lastName, role, createdAt FROM users WHERE id = ?`, 
    [req.user.id], (err, user) => {
      if (err || !user) return res.status(404).json({ error: 'Utilisateur non trouve' });
      res.json(user);
    }
  );
});

const components = [
  {
    id: 'electrovanne_eau',
    name: "Electrovanne d'eau",
    category: 'hydraulique',
    function: "Controle l'arrivee d'eau dans la chambre",
    principle: "Bobine electromagnetique qui actionne un clapet pour ouvrir/fermer le passage d'eau",
    location: "Entree d'eau, avant la chambre de sterilisation",
    normalValues: { voltage: '24V DC', resistance: '80-120 Ohm', current: '0.2-0.3A' },
    interactions: ['pompe_eau', 'capteur_niveau', 'carte_commande'],
    symptoms: ['Pas de remplissage', "Fuite d'eau", 'Bruit anormal', 'Surchauffe'],
    controls: ['Mesure tension', 'Mesure resistance bobine', 'Test manuel', 'Controle fuites'],
    repairs: ['Remplacement bobine', 'Nettoyage clapet', 'Remplacement complet'],
    preventive: "Verifier les fuites tous les 3 mois, nettoyer le filtre"
  },
  {
    id: 'pompe_vide',
    name: "Pompe a vide",
    category: 'pneumatique',
    function: "Cree le vide dans la chambre pour evacuer l'air",
    principle: "Pompe rotative a palettes ou a membrane qui aspire l'air",
    location: "Connectee a la chambre via un condenseur",
    normalValues: { vacuum: '-0.8 a -0.95 bar', power: '400W', current: '2-3A' },
    interactions: ['condenseur', 'pressostat_vide', 'soupape_securite', 'carte_commande'],
    symptoms: ['Vide insuffisant', 'Bruit excessif', 'Surchauffe', 'Pas de vide du tout'],
    controls: ['Mesure depression', 'Controle huile', 'Test fonctionnement', 'Controle temperature'],
    repairs: ['Changement huile', 'Remplacement palettes', 'Remplacement pompe'],
    preventive: "Changer l'huile tous les 6 mois, verifier les joints"
  },
  {
    id: 'resistance_chaudiere',
    name: 'Resistance chauffante',
    category: 'thermique',
    function: "Chauffe l'eau pour produire de la vapeur",
    principle: 'Effet Joule : passage du courant electrique dans une resistance',
    location: 'Dans la chaudiere / generateur de vapeur',
    normalValues: { resistance: '20-40 Ohm', voltage: '230V AC', power: '3000-6000W' },
    interactions: ['thermostat', 'carte_commande', 'capteur_temp', 'contacteur'],
    symptoms: ['Pas de chauffe', 'Chauffe lente', 'Surchauffe', 'Disjoncteur saute'],
    controls: ['Mesure resistance', 'Mesure isolation', 'Controle contacteur', 'Test sous tension'],
    repairs: ['Remplacement resistance', 'Nettoyage calcaire', 'Remplacement contacteur'],
    preventive: "Detartrage tous les 6 mois, verifier les connexions"
  },
  {
    id: 'pt100_chambre',
    name: 'Sonde PT100 (Chambre)',
    category: 'capteur',
    function: 'Mesure la temperature dans la chambre de sterilisation',
    principle: 'Variation de resistance du platine selon la temperature (100Ohm a 0C)',
    location: 'Dans la chambre, generalement au fond ou sur le cote',
    normalValues: { resistance_0c: '100 Ohm', resistance_100c: '138.5 Ohm', tolerance: '+/-0.1C' },
    interactions: ['carte_commande', 'afficheur', 'regulateur_temp'],
    symptoms: ['Temperature erronnee', 'Erreur sonde', 'Temperature instable', 'Derive'],
    controls: ['Mesure resistance', 'Comparaison thermometre', 'Test immersion glace', 'Controle cablage'],
    repairs: ['Remplacement sonde', 'Recalibration', 'Reparation cable'],
    preventive: 'Verification annuelle avec bain thermostathe'
  },
  {
    id: 'pressostat_pression',
    name: 'Pressostat de pression',
    category: 'capteur',
    function: 'Mesure et controle la pression de vapeur dans la chambre',
    principle: 'Capteur piezoelectrique ou membrane qui convertit la pression en signal electrique',
    location: 'Sur la chambre de sterilisation',
    normalValues: { range: '0-3 bar', output: '4-20 mA', accuracy: '+/-0.5%' },
    interactions: ['carte_commande', 'soupape_securite', 'electrovanne_vapeur'],
    symptoms: ['Pression erronnee', 'Pas de montee en pression', 'Pression excessive', 'Signal erratique'],
    controls: ['Mesure signal 4-20mA', 'Comparaison manometre', 'Test etancheite', 'Verification zero'],
    repairs: ['Remplacement capteur', 'Recalibration', 'Nettoyage connexion'],
    preventive: 'Calibration annuelle, verifier les raccords'
  },
  {
    id: 'carte_commande',
    name: 'Carte electronique de commande',
    category: 'electronique',
    function: 'Gere tous les cycles, capteurs et actionneurs de l autoclave',
    principle: 'Microcontroleur qui execute le programme de sterilisation',
    location: 'Boitier electronique, generalement a l arriere ou sur le cote',
    normalValues: { voltage: '24V DC', temp: '< 50C', leds: 'Vert = OK' },
    interactions: ['ALL_COMPONENTS'],
    symptoms: ['Erreur systeme', 'Cycle bloque', 'Affichage erronne', 'Pas de reponse'],
    controls: ['Verification LEDs', 'Mesure tensions', 'Test entrees/sorties', 'Diagnostic auto'],
    repairs: ['Remplacement fusibles', 'Reprogrammation', 'Remplacement carte'],
    preventive: 'Nettoyage ventilateurs, protection surtensions'
  },
  {
    id: 'soupape_securite',
    name: 'Soupape de securite',
    category: 'mecanique',
    function: 'Protege contre les surpressions en evacuant la vapeur excedentaire',
    principle: 'Ressort regle a une pression limite, s ouvre au-dela',
    location: 'Sur la chambre de sterilisation',
    normalValues: { opening_pressure: '2.5-3 bar', reseat: '2.2 bar', test: 'Annuel' },
    interactions: ['chambre', 'pressostat', 'carte_commande'],
    symptoms: ['Fuite permanente', 'Ne s ouvre pas', 'S ouvre trop tot', 'Bruit de fuite'],
    controls: ["Test d'ouverture", 'Controle etancheite', 'Verification ressort', 'Test bench'],
    repairs: ['Remplacement soupape', 'Reglage pression', 'Nettoyage siege'],
    preventive: 'Test annuel par organisme agree'
  },
  {
    id: 'verrou_porte',
    name: 'Systeme de verrouillage de porte',
    category: 'mecanique',
    function: "Empêche l'ouverture de la porte pendant le cycle et sous pression",
    principle: 'Verin pneumatique ou electromagnetique + capteur de position',
    location: 'Sur la porte de la chambre',
    normalValues: { voltage: '24V DC', pressure: '4-6 bar', detection: 'Capteur inductif' },
    interactions: ['carte_commande', 'electrovanne_verrou', 'capteur_position'],
    symptoms: ['Porte ne se ferme pas', 'Verrouillage impossible', 'Ouverture en cycle', 'Erreur verrou'],
    controls: ['Test verrouillage', 'Mesure tension', 'Controle capteur', 'Inspection mecanique'],
    repairs: ['Remplacement verin', 'Reglage capteur', 'Lubrification', 'Remplacement joints'],
    preventive: 'Lubrification mensuelle, verifier les joints'
  },
  {
    id: 'electrovanne_vapeur',
    name: 'Electrovanne de vapeur',
    category: 'hydraulique',
    function: "Controle l'injection de vapeur dans la chambre",
    principle: "Bobine electromagnetique actionnant un clapet pour vapeur",
    location: 'Entre la chaudiere et la chambre',
    normalValues: { voltage: '24V DC', resistance: '80-120 Ohm', temp_max: '180C' },
    interactions: ['chaudiere', 'carte_commande', 'pressostat', 'pt100'],
    symptoms: ["Pas d'injection vapeur", 'Fuite vapeur', 'Montee pression lente', 'Bruit anormal'],
    controls: ['Mesure tension', 'Test manuel', 'Controle fuites', 'Mesure temperature'],
    repairs: ['Remplacement bobine', 'Nettoyage siege', 'Remplacement complet'],
    preventive: 'Verifier les fuites, nettoyer tous les 3 mois'
  },
  {
    id: 'condenseur',
    name: 'Condenseur',
    category: 'thermique',
    function: "Condense la vapeur en eau lors de la phase de vide et d'evacuation",
    principle: 'Echange thermique : vapeur chaude + eau froide = condensation',
    location: 'Entre la chambre et la pompe a vide',
    normalValues: { temp_in: '120-134C', temp_out: '30-50C', debit_eau: '50-100 L/h' },
    interactions: ['pompe_vide', 'chambre', 'electrovanne_eau'],
    symptoms: ['Pompe a vide brulante', 'Vide insuffisant', 'Eau chaude en sortie', 'Bruit anormal'],
    controls: ['Controle debit eau', 'Mesure temperatures', 'Inspection encrassement', 'Test etancheite'],
    repairs: ['Nettoyage tubes', 'Remplacement joints', 'Remplacement condenseur'],
    preventive: 'Nettoyage chimique annuel, verifier debit eau'
  },
  {
    id: 'pompe_eau',
    name: "Pompe de circulation d'eau",
    category: 'hydraulique',
    function: "Fait circuler l'eau dans le circuit de refroidissement",
    principle: 'Pompe centrifuge actionnee par un moteur electrique',
    location: 'Circuit de refroidissement',
    normalValues: { voltage: '230V AC', current: '1-2A', debit: '100-200 L/h' },
    interactions: ['condenseur', 'carte_commande', 'capteur_debit'],
    symptoms: ['Pas de circulation', 'Debit faible', 'Bruit excessif', 'Surchauffe'],
    controls: ['Mesure tension', 'Mesure courant', 'Test debit', 'Controle roulements'],
    repairs: ['Remplacement joints', 'Remplacement roulements', 'Remplacement pompe'],
    preventive: 'Verifier les joints, controle annuel'
  },
  {
    id: 'contacteur',
    name: 'Contacteur de puissance',
    category: 'electrique',
    function: 'Commande la resistance chauffante et autres charges importantes',
    principle: 'Relais electromagnetique a forte capacite de coupure',
    location: 'Armoire electrique',
    normalValues: { coil_voltage: '24V DC', contact_rating: '16-32A', resistance: '300-500 Ohm' },
    interactions: ['resistance', 'carte_commande', 'fusible'],
    symptoms: ['Pas de chauffe', 'Sifflement', 'Contacts brules', 'Bobine chaude'],
    controls: ['Mesure tension bobine', 'Mesure resistance', 'Inspection contacts', 'Test manuel'],
    repairs: ['Nettoyage contacts', 'Remplacement bobine', 'Remplacement contacteur'],
    preventive: 'Inspection visuelle tous les 6 mois'
  },
  {
    id: 'fusible',
    name: 'Fusible de protection',
    category: 'electrique',
    function: 'Protege le circuit contre les surintensites',
    principle: 'Filament qui fond au-dela d un courant limite',
    location: 'Armoire electrique, sur le circuit de puissance',
    normalValues: { rating: '10-16A', voltage: '250V', type: 'gG ou aM' },
    interactions: ['contacteur', 'resistance', 'carte_commande'],
    symptoms: ['Circuit mort', 'Fusible souffle', 'Clignotement', 'Pas de puissance'],
    controls: ['Test continuite', 'Inspection visuelle', 'Mesure courant circuit'],
    repairs: ['Remplacement fusible', 'Recherche cause surcharge'],
    preventive: 'Verification visuelle mensuelle'
  },
  {
    id: 'capteur_niveau',
    name: "Capteur de niveau d'eau",
    category: 'capteur',
    function: "Detecte le niveau d'eau dans le reservoir ou la chambre",
    principle: 'Capteur capacitif, flotteur ou conductivite',
    location: "Reservoir d'eau ou chambre de sterilisation",
    normalValues: { voltage: '24V DC', output: 'PNP/NPN', detection: 'Min/Max' },
    interactions: ['electrovanne_eau', 'pompe_eau', 'carte_commande'],
    symptoms: ['Niveau erronne', 'Pas de remplissage', 'Debordement', 'Signal instable'],
    controls: ['Test avec objet metallique', 'Mesure tension', 'Verification cablage', 'Test flotteur'],
    repairs: ['Nettoyage capteur', 'Remplacement flotteur', 'Remplacement capteur'],
    preventive: 'Nettoyage mensuel, verifier les connexions'
  },
  {
    id: 'thermostat',
    name: 'Thermostat de securite',
    category: 'capteur',
    function: 'Coupe la chauffe en cas de surtemperature',
    principle: 'Bimetallique ou capteur electronique avec seuil de coupure',
    location: 'Sur la chaudiere ou la resistance',
    normalValues: { threshold: '145-150C', reset: 'Manuel ou auto', voltage: '250V' },
    interactions: ['resistance', 'contacteur', 'carte_commande'],
    symptoms: ['Chauffe coupee', 'Ne se rearme pas', 'Declenchement premature', 'Pas de chauffe'],
    controls: ['Test continuite', 'Mesure temperature seuil', 'Test rearmement', 'Inspection contacts'],
    repairs: ['Rearmement manuel', 'Remplacement thermostat', 'Reglage seuil'],
    preventive: 'Test fonctionnel annuel'
  }
];

app.get('/api/components', (req, res) => {
  res.json(components);
});

app.get('/api/components/:id', (req, res) => {
  const comp = components.find(c => c.id === req.params.id);
  if (!comp) return res.status(404).json({ error: 'Composant non trouve' });
  res.json(comp);
});

const failureScenarios = [
  {
    id: 'panne_001',
    name: "Electrovanne d'eau bloquee fermee",
    description: "L'electrovanne d'eau ne s'ouvre pas. La chambre ne se remplit pas.",
    faultyComponent: 'electrovanne_eau',
    failureType: 'blocked_closed',
    symptoms: {
      initial: [
        'Le cycle demarre normalement',
        'La phase de remplissage ne commence pas',
        'Le niveau d eau reste a 0%',
        'Le cycle est interrompu apres timeout'
      ],
      measurements: {
        'electrovanne_eau': { voltage: '24V (OK)', resistance: 'Infini (circuit ouvert)', current: '0A' },
        'capteur_niveau': { signal: '0% (pas d eau detectee)' },
        'pompe_eau': { status: 'En attente (pas d eau)' }
      }
    },
    diagnosticPath: [
      { step: 1, action: 'Verifier commande electrovanne', expected: '24V presents', interpretation: 'La carte commande bien, le probleme est en aval' },
      { step: 2, action: 'Mesurer resistance bobine', expected: 'Infini (circuit ouvert)', interpretation: 'Bobine coupee ou connecteur debranche' },
      { step: 3, action: 'Verifier connectique', expected: 'Connecteur desserre', interpretation: 'Probleme de connexion ou bobine HS' },
      { step: 4, action: 'Test remplacement bobine', expected: 'Fonctionnement OK', interpretation: 'Bobine defectueuse a remplacer' }
    ],
    repair: "Remplacer la bobine de l'electrovanne ou l'electrovanne complete",
    difficulty: 'facile',
    category: 'electrique'
  },
  {
    id: 'panne_002',
    name: 'Pompe a vide usee - Vide insuffisant',
    description: 'Les palettes de la pompe a vide sont usees. Le vide atteint est insuffisant.',
    faultyComponent: 'pompe_vide',
    failureType: 'worn_blades',
    symptoms: {
      initial: [
        'Le cycle demarre',
        'La phase de vide commence',
        'La pression descend tres lentement',
        'Le vide ne descend pas en dessous de -0.4 bar',
        'La pompe fait un bruit anormal (grincement)',
        'Le cycle est interrompu - erreur vide insuffisant'
      ],
      measurements: {
        'pompe_vide': { voltage: '230V (OK)', current: '1.5A (sous-consommation)', vacuum: '-0.4 bar max', noise: 'Anormal' },
        'condenseur': { temp_in: '120C', temp_out: '45C', status: 'OK' },
        'pressostat_pression': { reading: '-0.4 bar', expected: '-0.8 bar' }
      }
    },
    diagnosticPath: [
      { step: 1, action: 'Controler le vide atteint', expected: '-0.4 bar (insuffisant)', interpretation: 'Pompe a vide defectueuse ou fuite' },
      { step: 2, action: 'Test etancheite (Leak Test)', expected: 'Etancheite OK', interpretation: 'Pas de fuite, probleme cote pompe' },
      { step: 3, action: "Controler le niveau d'huile", expected: 'Niveau OK', interpretation: 'Huile OK mais pompe usee' },
      { step: 4, action: 'Ecouter le bruit de la pompe', expected: 'Grincement', interpretation: 'Palettes usees, remplacement necessaire' }
    ],
    repair: 'Remplacer les palettes de la pompe a vide ou la pompe complete',
    difficulty: 'moyen',
    category: 'mecanique'
  },
  {
    id: 'panne_003',
    name: 'Resistance chauffante coupee',
    description: 'La resistance chauffante est coupee (circuit ouvert). Pas de production de vapeur.',
    faultyComponent: 'resistance_chaudiere',
    failureType: 'open_circuit',
    symptoms: {
      initial: [
        'Le cycle demarre',
        'Le remplissage et le vide se deroulent normalement',
        "La phase d'injection vapeur commence",
        'La temperature ne monte pas',
        'La pression reste a 0',
        'Le cycle est interrompu - timeout chauffe'
      ],
      measurements: {
        'resistance_chaudiere': { resistance: 'Infini (circuit ouvert)', voltage: '0V (contacteur ouvert)', current: '0A' },
        'contacteur': { coil_voltage: '24V (commande)', contacts: 'Ouverts (pas de puissance)' },
        'pt100_chambre': { temperature: '20C (ambiante)', status: 'OK' },
        'carte_commande': { status: 'Demande chauffe active', error: 'Timeout chauffe' }
      }
    },
    diagnosticPath: [
      { step: 1, action: 'Verifier temperature chambre', expected: '20C (pas de chauffe)', interpretation: 'Probleme de chauffe ou de mesure' },
      { step: 2, action: 'Mesurer resistance chauffante', expected: 'Infini (circuit ouvert)', interpretation: 'Resistance coupee ou fusible' },
      { step: 3, action: 'Verifier fusible', expected: 'Fusible OK', interpretation: 'Resistance defectueuse' },
      { step: 4, action: 'Mesurer tension aux bornes resistance', expected: '0V', interpretation: 'Contacteur ne ferme pas ou resistance coupee' },
      { step: 5, action: 'Test contacteur (commande bobine)', expected: '24V presents, contacts ouverts', interpretation: 'Contacteur OK, resistance coupee' }
    ],
    repair: 'Remplacer la resistance chauffante',
    difficulty: 'moyen',
    category: 'electrique'
  },
  {
    id: 'panne_004',
    name: 'Sonde PT100 derivee',
    description: 'La sonde PT100 affiche une temperature superieure a la realite (derive positive).',
    faultyComponent: 'pt100_chambre',
    failureType: 'drift_positive',
    symptoms: {
      initial: [
        'Le cycle demarre',
        'La temperature affichee monte tres vite',
        'La temperature affichee atteint 134C alors que la pression est faible',
        'Le cycle semble se derouler normalement',
        'Les instruments de controle montrent une temperature reelle de 110C'
      ],
      measurements: {
        'pt100_chambre': { resistance: '155 Ohm (equiv. ~140C)', actual_temp: '110C', displayed: '134C' },
        'pressostat_pression': { pressure: '1.2 bar (equiv. 121C)', status: 'OK' },
        'resistance_chaudiere': { status: 'Fonctionne', current: '13A' },
        'carte_commande': { status: 'Cycle en cours', plateau: 'Atteint (affiche)' }
      }
    },
    diagnosticPath: [
      { step: 1, action: 'Comparer temperature affichee et pression', expected: '134C affichee / 1.2 bar (incoherent)', interpretation: 'La pression ne correspond pas a la temperature -> sonde ou pressostat' },
      { step: 2, action: 'Mesurer resistance PT100', expected: '155 Ohm (equiv. ~140C)', interpretation: 'La sonde est derivee (valeur trop haute)' },
      { step: 3, action: 'Verifier avec thermometre de reference', expected: '110C reelle', interpretation: 'Confirmation : la sonde affiche +24C de derive' },
      { step: 4, action: 'Controler cablage et connexions', expected: 'Connexions OK', interpretation: 'Sonde elle-meme defectueuse' }
    ],
    repair: 'Remplacer la sonde PT100 et recalibrer le systeme',
    difficulty: 'difficile',
    category: 'capteur'
  },
  {
    id: 'panne_005',
    name: 'Pressostat bloque a 0',
    description: 'Le pressostat reste bloque a 0 bar meme sous pression. La carte ne detecte pas la montee en pression.',
    faultyComponent: 'pressostat_pression',
    failureType: 'stuck_zero',
    symptoms: {
      initial: [
        'Le cycle demarre',
        'Le remplissage et le vide OK',
        "L'injection vapeur commence",
        'La temperature monte normalement',
        'La pression affichee reste a 0',
        'Le cycle continue indefiniment (pas de plateau)',
        'La securite thermique finit par se declencher'
      ],
      measurements: {
        'pressostat_pression': { signal: '4mA (0 bar)', actual_pressure: '2.1 bar', status: 'Bloque' },
        'pt100_chambre': { temperature: '134C', status: 'OK' },
        'resistance_chaudiere': { status: 'En chauffe continue', current: '13A' },
        'soupape_securite': { status: 'Pas encore ouverte', threshold: '2.5 bar' },
        'thermostat': { status: 'Declenchement imminent', temp: '145C' }
      }
    },
    diagnosticPath: [
      { step: 1, action: 'Comparer temperature et pression', expected: '134C / 0 bar (incoherent)', interpretation: 'Probleme de mesure de pression ou fuite massive' },
      { step: 2, action: 'Verifier avec manometre externe', expected: '2.1 bar', interpretation: 'La pression est reelle, le capteur est defectueux' },
      { step: 3, action: 'Mesurer signal 4-20mA du pressostat', expected: '4mA fixe', interpretation: 'Capteur bloque au minimum' },
      { step: 4, action: 'Verifier alimentation capteur', expected: '24V OK', interpretation: 'Capteur defectueux, pas de probleme d alimentation' }
    ],
    repair: 'Remplacer le pressostat de pression et verifier la calibration',
    difficulty: 'moyen',
    category: 'capteur'
  },
  {
    id: 'panne_006',
    name: 'Carte electronique - Sortie electrovanne vapeur HS',
    description: "La sortie de commande de l'electrovanne de vapeur sur la carte est defectueuse.",
    faultyComponent: 'carte_commande',
    failureType: 'output_fault',
    symptoms: {
      initial: [
        'Le cycle demarre',
        'Le remplissage et le vide OK',
        "La phase d'injection vapeur commence",
        'Pas de vapeur dans la chambre',
        'La temperature ne monte pas',
        'La pression reste a 0',
        'Erreur : timeout montee en temperature'
      ],
      measurements: {
        'electrovanne_vapeur': { voltage: '0V (pas de commande)', resistance: '95 Ohm (OK)', current: '0A' },
        'carte_commande': { status: 'Phase injection active', output_ev_vapeur: '0V (defectueux)', other_outputs: 'OK' },
        'pt100_chambre': { temperature: '20C', status: 'OK' },
        'resistance_chaudiere': { status: 'Chauffe OK', temp_chaudiere: '120C' }
      }
    },
    diagnosticPath: [
      { step: 1, action: 'Verifier tension electrovanne vapeur', expected: '0V (pas de commande)', interpretation: 'Probleme cote commande ou cablage' },
      { step: 2, action: 'Mesurer resistance bobine', expected: '95 Ohm (OK)', interpretation: 'Bobine OK, probleme en amont' },
      { step: 3, action: 'Verifier cablage entre carte et electrovanne', expected: 'Continuite OK', interpretation: 'Cablage OK, probleme sur la carte' },
      { step: 4, action: 'Mesurer tension sortie carte (EV vapeur)', expected: '0V (devrait etre 24V)', interpretation: 'Sortie de la carte defectueuse' },
      { step: 5, action: 'Verifier autres sorties de la carte', expected: '24V OK sur autres sorties', interpretation: 'Uniquement cette sortie est HS -> carte partiellement defectueuse' }
    ],
    repair: 'Remplacer la carte electronique de commande ou utiliser une sortie auxiliaire',
    difficulty: 'difficile',
    category: 'electronique'
  },
  {
    id: 'panne_007',
    name: 'Soupape de securite qui fuit',
    description: 'La soupape de securite fuit en permanence, empechant la montee en pression.',
    faultyComponent: 'soupape_securite',
    failureType: 'leak',
    symptoms: {
      initial: [
        'Le cycle demarre',
        'Le remplissage et le vide OK',
        "L'injection vapeur commence",
        'La pression monte tres lentement',
        'Bruit de fuite audible (sifflement)',
        'Vapeur visible a la soupape',
        'Le cycle atteint le timeout'
      ],
      measurements: {
        'soupape_securite': { status: 'Fuite permanente', opening_pressure: '1.5 bar (premature)', reseat: 'Ne referme pas' },
        'pressostat_pression': { pressure: '1.0 bar max', status: 'Montee lente' },
        'pt100_chambre': { temperature: '110C', status: 'Montee lente' },
        'resistance_chaudiere': { status: 'Chauffe continue', current: '13A' },
        'electrovanne_vapeur': { status: 'Ouverte', voltage: '24V' }
      }
    },
    diagnosticPath: [
      { step: 1, action: 'Ecouter et observer', expected: 'Sifflement + vapeur a la soupape', interpretation: 'Fuite a la soupape de securite' },
      { step: 2, action: 'Verifier pression atteinte', expected: '1.0 bar max', interpretation: 'Pression insuffisante, fuite ou puissance insuffisante' },
      { step: 3, action: 'Test etancheite circuit', expected: 'Fuite localisee a la soupape', interpretation: 'Soupape defectueuse' },
      { step: 4, action: "Controler pression d'ouverture", expected: '1.5 bar (devrait etre 2.5 bar)', interpretation: 'Soupape dereglee ou ressort affaibli' }
    ],
    repair: 'Remplacer la soupape de securite et verifier le reglage',
    difficulty: 'moyen',
    category: 'mecanique'
  },
  {
    id: 'panne_008',
    name: 'Verrouillage de porte defectueux',
    description: 'Le capteur de position du verrou ne detecte pas la fermeture. Le cycle ne demarre pas.',
    faultyComponent: 'verrou_porte',
    failureType: 'sensor_fault',
    symptoms: {
      initial: [
        'La porte semble bien fermee',
        'Le cycle ne demarre pas',
        'Message d erreur : "Porte non verrouillee"',
        'Le voyant de verrouillage ne s allume pas',
        'Aucune phase ne commence'
      ],
      measurements: {
        'verrou_porte': { voltage: '24V', verin: 'Actionne', capteur_signal: '0 (non detecte)' },
        'carte_commande': { status: 'Attente verrouillage', error: 'Porte non verrouillee' },
        'capteur_position': { alignment: 'Decale', distance: '5mm (trop eloigne)' }
      }
    },
    diagnosticPath: [
      { step: 1, action: 'Verifier visuellement le verrouillage', expected: 'Verin actionne mais voyant eteint', interpretation: 'Probleme de detection, pas de mecanique' },
      { step: 2, action: 'Mesurer tension verin', expected: '24V OK', interpretation: 'Commande OK, probleme de capteur' },
      { step: 3, action: 'Controler capteur de position', expected: 'Signal 0 (devrait etre 1)', interpretation: 'Capteur ne detecte pas la position' },
      { step: 4, action: 'Verifier alignement capteur', expected: 'Decale de 5mm', interpretation: 'Capteur deregle ou defectueux' }
    ],
    repair: 'Realigner le capteur de position ou le remplacer',
    difficulty: 'facile',
    category: 'mecanique'
  },
  {
    id: 'panne_009',
    name: 'Condenseur encrasse',
    description: 'Le condenseur est encrasse (calcaire/saletes). La condensation est inefficace, la pompe a vide surchauffe.',
    faultyComponent: 'condenseur',
    failureType: 'clogged',
    symptoms: {
      initial: [
        'Le cycle demarre',
        'Le vide initial est OK',
        'La phase de sterilisation OK',
        "L'evacuation est tres lente",
        'La pompe a vide devient tres chaude',
        'Bruit anormal de la pompe',
        'Erreur : surchauffe pompe a vide'
      ],
      measurements: {
        'condenseur': { temp_in: '134C', temp_out: '85C (trop chaud)', debit_eau: '30 L/h (faible)', status: 'Encrasse' },
        'pompe_vide': { temp: '85C (surchauffe)', vacuum: '-0.6 bar (insuffisant)', status: 'Protection thermique' },
        'pressostat_pression': { pressure: '0.3 bar (evacuation lente)', status: 'OK' }
      }
    },
    diagnosticPath: [
      { step: 1, action: 'Controler temperature pompe a vide', expected: '85C (surchauffe)', interpretation: 'Pompe travaille trop, probablement condenseur inefficace' },
      { step: 2, action: 'Mesurer temperature entree/sortie condenseur', expected: '134C / 85C (ecart insuffisant)', interpretation: 'Condenseur ne refroidit pas assez' },
      { step: 3, action: 'Verifier debit eau condenseur', expected: '30 L/h (insuffisant)', interpretation: 'Debit faible ou echange thermique degrade' },
      { step: 4, action: 'Inspection visuelle condenseur', expected: 'Depots calcaires visibles', interpretation: 'Encrassement du condenseur' }
    ],
    repair: 'Detartrer ou remplacer le condenseur',
    difficulty: 'moyen',
    category: 'thermique'
  },
  {
    id: 'panne_010',
    name: 'Contacteur de puissance contacts brules',
    description: 'Les contacts du contacteur sont oxydes/brules. La resistance ne recoit pas la puissance.',
    faultyComponent: 'contacteur',
    failureType: 'burnt_contacts',
    symptoms: {
      initial: [
        'Le cycle demarre',
        'Le remplissage et le vide OK',
        "L'injection vapeur commence",
        'La temperature ne monte pas ou tres lentement',
        'La resistance est commandee (24V bobine)',
        'Pas de courant dans la resistance',
        'Timeout chauffe'
      ],
      measurements: {
        'contacteur': { coil_voltage: '24V (commande)', contact_voltage: '0V (contacts ouverts)', resistance: '350 Ohm (OK)', contacts: 'Brules/oxydes' },
        'resistance_chaudiere': { voltage: '0V', resistance: '25 Ohm (OK)', current: '0A' },
        'fusible': { status: 'OK', continuite: 'Passant' },
        'carte_commande': { status: 'Demande chauffe active', output: '24V OK' }
      }
    },
    diagnosticPath: [
      { step: 1, action: 'Verifier commande bobine contacteur', expected: '24V presents', interpretation: 'Carte commande bien, probleme cote puissance' },
      { step: 2, action: 'Mesurer tension aux bornes resistance', expected: '0V', interpretation: 'Contacteur ne ferme pas ou resistance coupee' },
      { step: 3, action: 'Mesurer resistance chauffante', expected: '25 Ohm (OK)', interpretation: 'Resistance OK, contacteur defectueux' },
      { step: 4, action: 'Inspection visuelle contacts contacteur', expected: 'Contacts noirs/brules', interpretation: 'Contacts oxydes, ne conduisent plus' }
    ],
    repair: 'Nettoyer ou remplacer le contacteur de puissance',
    difficulty: 'moyen',
    category: 'electrique'
  },
  {
    id: 'panne_011',
    name: 'Fusible de puissance souffle',
    description: 'Le fusible de protection du circuit de chauffe est souffle.',
    faultyComponent: 'fusible',
    failureType: 'blown',
    symptoms: {
      initial: [
        'Le cycle demarre',
        'Le remplissage et le vide OK',
        "L'injection vapeur commence",
        'La temperature ne monte pas',
        'Le contacteur ne s active pas (pas de clic)',
        'Erreur : timeout chauffe'
      ],
      measurements: {
        'fusible': { continuite: 'Circuit ouvert', rating: '16A', status: 'Souffle' },
        'contacteur': { coil_voltage: '0V (pas de commande car securite)', status: 'Non commande' },
        'resistance_chaudiere': { voltage: '0V', status: 'Non alimentee' },
        'carte_commande': { status: 'Erreur securite', message: 'Protection activee' }
      }
    },
    diagnosticPath: [
      { step: 1, action: 'Verifier affichage erreur', expected: 'Erreur securite', interpretation: 'Protection electrique activee' },
      { step: 2, action: 'Controler fusible circuit chauffe', expected: 'Circuit ouvert', interpretation: 'Fusible souffle' },
      { step: 3, action: 'Rechercher cause de surcharge', expected: 'Resistance en court-circuit ou surtension', interpretation: 'Verifier resistance avant remplacement fusible' },
      { step: 4, action: 'Mesurer resistance chauffante', expected: '5 Ohm (court-circuit)', interpretation: 'Resistance en court-circuit = cause du fusible souffle' }
    ],
    repair: 'Remplacer la resistance chauffante ET le fusible',
    difficulty: 'facile',
    category: 'electrique'
  },
  {
    id: 'panne_012',
    name: 'Capteur de niveau defectueux',
    description: "Le capteur de niveau ne detecte pas l'eau. La chambre se remplit en continu ou pas du tout.",
    faultyComponent: 'capteur_niveau',
    failureType: 'false_reading',
    symptoms: {
      initial: [
        'Le cycle demarre',
        "L'electrovanne d'eau s'ouvre",
        "L'eau entre dans la chambre",
        'Le niveau affiche reste a 0%',
        "L'electrovanne reste ouverte",
        "Debordement d'eau possible",
        'Erreur : niveau non atteint'
      ],
      measurements: {
        'capteur_niveau': { signal: '0% (pas d eau)', actual_level: '80%', voltage: '24V', status: 'Defectueux' },
        'electrovanne_eau': { voltage: '24V (ouverte)', status: 'OK' },
        'pompe_eau': { status: 'Non demarree (pas de niveau OK)' },
        'carte_commande': { status: 'Attente niveau', error: 'Timeout remplissage' }
      }
    },
    diagnosticPath: [
      { step: 1, action: 'Verifier niveau affiche vs visuel', expected: '0% affiche / niveau reel eleve', interpretation: 'Capteur de niveau defectueux' },
      { step: 2, action: 'Mesurer tension alimentation capteur', expected: '24V OK', interpretation: 'Alimentation OK' },
      { step: 3, action: 'Test capteur avec objet metallique', expected: 'Pas de changement d etat', interpretation: 'Capteur ne repond plus' },
      { step: 4, action: 'Verifier cablage', expected: 'Continuite OK', interpretation: 'Capteur lui-meme defectueux' }
    ],
    repair: "Remplacer le capteur de niveau d'eau",
    difficulty: 'facile',
    category: 'capteur'
  }
];

app.get('/api/scenarios', (req, res) => {
  res.json(failureScenarios.map(s => ({
    id: s.id,
    name: s.name,
    description: s.description,
    difficulty: s.difficulty,
    category: s.category,
    faultyComponent: s.faultyComponent
  })));
});

app.get('/api/scenarios/:id', authMiddleware, (req, res) => {
  const scenario = failureScenarios.find(s => s.id === req.params.id);
  if (!scenario) return res.status(404).json({ error: 'Scenario non trouve' });
  res.json(scenario);
});

app.post('/api/scenarios/:id/start', authMiddleware, (req, res) => {
  const scenario = failureScenarios.find(s => s.id === req.params.id);
  if (!scenario) return res.status(404).json({ error: 'Scenario non trouve' });

  db.run(`INSERT INTO sessions (userId, scenarioId, status) VALUES (?, ?, 'active')`,
    [req.user.id, req.params.id],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({
        sessionId: this.lastID,
        scenario: {
          id: scenario.id,
          name: scenario.name,
          description: scenario.description,
          symptoms: scenario.symptoms.initial
        }
      });
    }
  );
});

app.post('/api/sessions/:id/diagnose', authMiddleware, (req, res) => {
  const { componentId, repairAction } = req.body;

  db.get(`SELECT * FROM sessions WHERE id = ? AND userId = ?`, [req.params.id, req.user.id], (err, session) => {
    if (err || !session) return res.status(404).json({ error: 'Session non trouvee' });

    const scenario = failureScenarios.find(s => s.id === session.scenarioId);
    const isCorrect = componentId === scenario.faultyComponent;

    db.run(`UPDATE sessions SET endTime = CURRENT_TIMESTAMP, status = 'completed', 
            diagnosisCorrect = ?, score = ? WHERE id = ?`,
      [isCorrect, isCorrect ? 100 : 0, req.params.id],
      function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({
          correct: isCorrect,
          score: isCorrect ? 100 : 0,
          actualFaultyComponent: scenario.faultyComponent,
          repair: scenario.repair,
          diagnosticPath: scenario.diagnosticPath
        });
      }
    );
  });
});

const trainingModules = [
  {
    id: 'module_1',
    title: 'Module 1 : Presentation generale',
    description: 'Role, types et importance de la sterilisation',
    duration: '30 min',
    sections: [
      {
        title: '1.1 Role d un autoclave',
        content: 'Un autoclave est un appareil de sterilisation utilise dans les etablissements de sante pour eliminer tous les micro-organismes (bacteries, virus, champignons, spores) des instruments medicaux et du materiel de laboratoire.',
        keyPoints: [
          'Sterilisation par vapeur d eau sous pression',
          'Temperature typique : 121C ou 134C',
          'Pression correspondante : 1 a 2 bar au-dessus de la pression atmospherique',
          'Duree : 15 a 30 minutes selon le cycle'
        ]
      },
      {
        title: '1.2 Domaines d utilisation',
        content: 'Les autoclaves sont utilises dans :',
        keyPoints: [
          'Hopitaux et cliniques (sterilisation des instruments chirurgicaux)',
          'Laboratoires de biologie medicale',
          'Pharmacies (preparation de medicaments steriles)',
          'Industrie agroalimentaire',
          'Tatouage et piercing (sterilisation des aiguilles)'
        ]
      },
      {
        title: '1.3 Risques d une mauvaise sterilisation',
        content: 'Une sterilisation defectueuse peut entrainer :',
        keyPoints: [
          'Infections nosocomiales (infections acquises en milieu hospitalier)',
          'Contamination croisee entre patients',
          'Echec des interventions chirurgicales',
          'Responsabilite legale de l etablissement',
          'Rappel de lots de produits steriles'
        ]
      },
      {
        title: '1.4 Types d autoclaves',
        content: 'Classification selon la norme EN 13060 :',
        keyPoints: [
          'Classe B : Le plus performant, vide pousse, pour tous types de charges (materiel poreux, cannele, emballe)',
          'Classe S : Vide specifique, pour charges specifiques definies par le fabricant',
          'Classe N : Sans vide, pour charges massives non emballees uniquement'
        ]
      }
    ]
  },
  {
    id: 'module_2',
    title: 'Module 2 : Fonctionnement complet',
    description: 'Circuits et fonctionnement de l autoclave',
    duration: '45 min',
    sections: [
      {
        title: '2.1 Circuit d eau',
        content: "Le circuit d eau assure l alimentation en eau demineralisee pour la production de vapeur.",
        keyPoints: [
          "Reservoir d eau demineralisee",
          'Pompe de remplissage',
          "Electrovanne d entree d eau",
          'Capteur de niveau',
          'Chaudiere / Generateur de vapeur',
          'Circuit de refroidissement du condenseur'
        ]
      },
      {
        title: '2.2 Circuit vapeur',
        content: 'Le circuit vapeur transporte la vapeur produite vers la chambre de sterilisation.',
        keyPoints: [
          'Generateur de vapeur (chaudiere)',
          'Electrovanne de vapeur',
          'Chambre de sterilisation',
          'Condenseur',
          'Pompe a vide',
          'Soupape de securite',
          'Evacuation des condensats'
        ]
      },
      {
        title: '2.3 Circuit pneumatique',
        content: 'Le circuit pneumatique actionne les verins et les verrouillages.',
        keyPoints: [
          'Compresseur (ou reseau air comprime)',
          'Regulateur de pression',
          'Electrodistributeurs',
          'Verins de verrouillage de porte',
          'Verins d etancheite'
        ]
      },
      {
        title: '2.4 Circuit electrique',
        content: 'Le circuit electrique alimente tous les actionneurs et capteurs.',
        keyPoints: [
          'Alimentation 230V monophase ou 400V triphase',
          'Resistances chauffantes (puissance)',
          'Contacteurs de puissance',
          'Fusibles de protection',
          'Alimentation 24V pour commandes',
          'Carte electronique de controle'
        ]
      },
      {
        title: '2.5 Circuit electronique',
        content: 'Le circuit electronique gere la logique de controle et la regulation.',
        keyPoints: [
          'Microcontroleur / PLC',
          'Carte d entrees (capteurs)',
          'Carte de sorties (electrovannes, relais)',
          'Afficheur et interface utilisateur',
          'Memoire des cycles',
          'Communication (USB, Ethernet, RS232)'
        ]
      }
    ]
  },
  {
    id: 'module_3',
    title: 'Module 3 : Les cycles de sterilisation',
    description: 'Cycles 121C et 134C, phases detaillees',
    duration: '40 min',
    sections: [
      {
        title: '3.1 Cycle 121C',
        content: 'Cycle standard pour la sterilisation de la plupart des instruments.',
        keyPoints: [
          'Temperature : 121C +/- 1C',
          'Pression : 1.0 a 1.1 bar (relative)',
          'Duree du plateau : 15 a 30 minutes',
          'Applications : Instruments chirurgicaux, textiles, verre'
        ]
      },
      {
        title: '3.2 Cycle 134C',
        content: 'Cycle a haute temperature pour les charges resistantes et les spores.',
        keyPoints: [
          'Temperature : 134C +/- 1C',
          'Pression : 2.0 a 2.1 bar (relative)',
          'Duree du plateau : 3 a 10 minutes',
          'Applications : Materiel cannele, charges poreuses, destruction des spores'
        ]
      },
      {
        title: '3.3 Phases du cycle',
        content: 'Un cycle de sterilisation comprend les phases suivantes :',
        keyPoints: [
          '1. Remplissage : Introduction d eau dans la chambre',
          '2. Prechauffage : Montee en temperature initiale',
          '3. Vide : Evacuation de l air par la pompe a vide',
          '4. Injection vapeur : Introduction de vapeur dans la chambre',
          '5. Montee en pression : Augmentation progressive de la pression',
          '6. Plateau de sterilisation : Maintien temperature/pression',
          '7. Evacuation : Evacuation de la vapeur et des condensats',
          '8. Sechage : Sechage sous vide des charges',
          '9. Fin du cycle : Retour a la pression atmospherique'
        ]
      }
    ]
  },
  {
    id: 'module_4',
    title: 'Module 4 : Les composants',
    description: 'Fiches techniques des composants principaux',
    duration: '60 min',
    sections: []
  }
];

app.get('/api/training', (req, res) => {
  res.json(trainingModules);
});

app.get('/api/training/:id', (req, res) => {
  const module = trainingModules.find(m => m.id === req.params.id);
  if (!module) return res.status(404).json({ error: 'Module non trouve' });
  res.json(module);
});

app.get('/api/admin/users', authMiddleware, adminMiddleware, (req, res) => {
  db.all(`SELECT id, email, firstName, lastName, role, createdAt FROM users ORDER BY createdAt DESC`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.get('/api/admin/sessions', authMiddleware, adminMiddleware, (req, res) => {
  db.all(`SELECT s.*, u.email, u.firstName, u.lastName 
          FROM sessions s 
          JOIN users u ON s.userId = u.id 
          ORDER BY s.startTime DESC`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.get('/api/admin/stats', authMiddleware, adminMiddleware, (req, res) => {
  db.get(`SELECT COUNT(*) as totalUsers FROM users`, [], (err, users) => {
    db.get(`SELECT COUNT(*) as totalSessions FROM sessions`, [], (err, sessions) => {
      db.get(`SELECT COUNT(*) as activeSessions FROM sessions WHERE status = 'active'`, [], (err, active) => {
        db.get(`SELECT AVG(score) as avgScore FROM sessions WHERE status = 'completed'`, [], (err, avg) => {
          db.get(`SELECT COUNT(*) as correctDiagnoses FROM sessions WHERE diagnosisCorrect = 1`, [], (err, correct) => {
            res.json({
              totalUsers: users.totalUsers,
              totalSessions: sessions.totalSessions,
              activeSessions: active.activeSessions,
              averageScore: avg.avgScore || 0,
              correctDiagnoses: correct.correctDiagnoses,
              successRate: sessions.totalSessions > 0 ? (correct.correctDiagnoses / sessions.totalSessions * 100).toFixed(1) : 0
            });
          });
        });
      });
    });
  });
});

app.get('/api/progress', authMiddleware, (req, res) => {
  db.all(`SELECT * FROM progress WHERE userId = ?`, [req.user.id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/progress', authMiddleware, (req, res) => {
  const { moduleId, completed, score } = req.body;
  db.run(`INSERT OR REPLACE INTO progress (userId, moduleId, completed, score, completedAt) 
          VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)`,
    [req.user.id, moduleId, completed, score],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true });
    }
  );
});

// Sert le frontend (React build) en production, pour n'avoir qu'un seul service à héberger.
const clientBuildPath = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientBuildPath));

// Toute route qui n'est pas /api/... renvoie l'app React (routing côté client).
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(clientBuildPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`BMS Server running on port ${PORT}`);
  console.log(`API disponible sur http://localhost:${PORT}/api`);
});

module.exports = app;
