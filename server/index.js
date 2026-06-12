require('dotenv').config();
const express   = require('express');
const http      = require('http');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');
const { creerEtat, jouerCoup, coupsLegaux, CASES_PAR_JOUEUR } = require('./game-engine');

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
    cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.use(express.static('public'));
app.use(express.json());

// ── Stockage des salles en mémoire ───────────────────────────────────────────
const salles = {};

// ── Route principale ─────────────────────────────────────────────────────────
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/../public/index.html');
});

// ── Utilitaire : envoyer l'état à tous les joueurs d'une salle ───────────────
function diffuserEtat(salle) {
    io.to(salle.id).emit('etat_jeu', {
        plateau:    salle.etat.plateau,
        scores:     salle.etat.scores,
        tourActuel: salle.etat.tourActuel,
        termine:    salle.etat.termine,
        gagnant:    salle.etat.gagnant,
        message:    salle.etat.message,
        joueurs:    salle.joueurs
    });
}

// ── Socket.io ────────────────────────────────────────────────────────────────
io.on('connection', (socket) => {
    console.log('Connexion :', socket.id);

    // ── Créer une salle ──────────────────────────────────────────────────────
    socket.on('creer_salle', ({ nomJoueur, modeIA }) => {
        const idSalle = uuidv4().substring(0, 6).toUpperCase();
        const salle   = {
            id:      idSalle,
            etat:    creerEtat(),
            modeIA:  modeIA || false,
            joueurs: {
                sud:  { id: socket.id, nom: nomJoueur || 'Joueur 1' },
                nord: null
            }
        };
        salles[idSalle] = salle;
        socket.join(idSalle);
        socket.idSalle  = idSalle;
        socket.camp     = 'sud';

        socket.emit('salle_creee', { idSalle, camp: 'sud' });
        console.log(`Salle créée : ${idSalle} par ${nomJoueur}`);

        // Si mode IA, on ajoute l'IA comme joueur nord
        if (modeIA) {
            salle.joueurs.nord = { id: 'IA', nom: 'Intelligence Artificielle' };
            setTimeout(() => {
                socket.emit('adversaire_connecte', { nom: 'Intelligence Artificielle' });
                diffuserEtat(salle);
            }, 500);
        }
    });

    // ── Rejoindre une salle ──────────────────────────────────────────────────
    socket.on('rejoindre_salle', ({ idSalle, nomJoueur }) => {
        const salle = salles[idSalle.toUpperCase()];

        if (!salle) {
            socket.emit('erreur', { message: 'Salle introuvable.' });
            return;
        }
        if (salle.joueurs.nord) {
            socket.emit('erreur', { message: 'Salle déjà complète.' });
            return;
        }

        salle.joueurs.nord = { id: socket.id, nom: nomJoueur || 'Joueur 2' };
        socket.join(idSalle.toUpperCase());
        socket.idSalle = idSalle.toUpperCase();
        socket.camp    = 'nord';

        socket.emit('salle_rejointe', { idSalle: idSalle.toUpperCase(), camp: 'nord' });

        // Prévenir le joueur sud
        io.to(salle.joueurs.sud.id).emit('adversaire_connecte', { nom: nomJoueur });

        // Diffuser l'état initial aux deux joueurs
        diffuserEtat(salle);
        console.log(`${nomJoueur} a rejoint la salle ${idSalle}`);
    });

    // ── Jouer un coup ────────────────────────────────────────────────────────
    socket.on('jouer_coup', ({ index }) => {
        const salle = salles[socket.idSalle];
        if (!salle) return;

        const joueur   = socket.camp;
        const resultat = jouerCoup(salle.etat, joueur, index);

        if (!resultat.succes) {
            socket.emit('coup_invalide', { message: resultat.message });
            return;
        }

        salle.etat = resultat.etat;
        diffuserEtat(salle);

        // Si mode IA et c'est le tour de l'IA
        if (salle.modeIA && !salle.etat.termine && salle.etat.tourActuel === 'nord') {
            setTimeout(() => jouerCoupIA(salle), 800);
        }
    });

    // ── Déconnexion ──────────────────────────────────────────────────────────
    socket.on('disconnect', () => {
        const salle = salles[socket.idSalle];
        if (salle) {
            io.to(salle.id).emit('adversaire_deconnecte', {
                message: 'Votre adversaire s\'est déconnecté.'
            });
            delete salles[socket.idSalle];
        }
        console.log('Déconnexion :', socket.id);
    });
});

// ── IA : algorithme Minimax simplifié ────────────────────────────────────────
function jouerCoupIA(salle) {
    if (salle.etat.termine) return;

    const coups = coupsLegaux(salle.etat, 'nord');
    if (coups.length === 0) return;

    // Choisir le coup qui maximise les captures
    let meilleurCoup  = coups[0];
    let meilleurScore = -Infinity;

    for (const index of coups) {
        const res = jouerCoup(salle.etat, 'nord', index);
        if (res.succes) {
            const gain = res.etat.scores.nord - salle.etat.scores.nord;
            if (gain > meilleurScore) {
                meilleurScore = gain;
                meilleurCoup  = index;
            }
        }
    }

    const resultat = jouerCoup(salle.etat, 'nord', meilleurCoup);
    if (resultat.succes) {
        salle.etat = resultat.etat;
        diffuserEtat(salle);
    }
}

// ── Démarrage serveur ────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Serveur Songho démarré sur http://localhost:${PORT}`);
});