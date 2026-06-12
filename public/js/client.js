const socket = io();
let modePartie  = null;
let idSalle     = null;
let jeuDemarre  = false;

function afficherEcran(idEcran, mode) {
    document.querySelectorAll('.ecran').forEach(e => e.classList.remove('actif'));
    document.getElementById(idEcran).classList.add('actif');
    if (mode) modePartie = mode;
}

function creerSalle() {
    const nom    = document.getElementById('input-nom-creer').value.trim() || 'Joueur 1';
    const modeIA = modePartie === 'ia';
    socket.emit('creer_salle', { nomJoueur: nom, modeIA });
}

function rejoindreSalle() {
    const nom  = document.getElementById('input-nom-rejoindre').value.trim() || 'Joueur 2';
    const code = document.getElementById('input-code').value.trim().toUpperCase();
    if (code.length === 0) { alert('Entrez un code de salle.'); return; }
    socket.emit('rejoindre_salle', { idSalle: code, nomJoueur: nom });
}

function quitterPartie() {
    jeuDemarre = false;
    afficherEcran('ecran-accueil');
    location.reload();
}

function nouvellePartie() {
    document.getElementById('modal-fin').classList.remove('show');
    jeuDemarre = false;
    afficherEcran('ecran-accueil');
}

function onCoupJoue(index) {
    socket.emit('jouer_coup', { index });
}

socket.on('salle_creee', ({ idSalle: id, camp }) => {
    idSalle = id;
    monCamp = camp;
    document.getElementById('affichage-code').textContent = id;
    afficherEcran('ecran-attente');
});

socket.on('salle_rejointe', ({ idSalle: id, camp }) => {
    idSalle = id;
    monCamp = camp;
    if (jeuDemarre === false) {
        jeuDemarre = true;
        demarrerJeu();
    }
});

socket.on('adversaire_connecte', () => {
    if (jeuDemarre === false) {
        jeuDemarre = true;
        demarrerJeu();
    }
});

socket.on('etat_jeu', (etat) => {
    if (jeuDemarre === false) return;
    mettreAJourEtat(etat);
    mettreAJourUI(etat);
});

socket.on('coup_invalide', ({ message }) => {
    document.getElementById('message-jeu').textContent = 'Coup invalide : ' + message;
});

socket.on('erreur', ({ message }) => {
    alert(message);
});

socket.on('adversaire_deconnecte', ({ message }) => {
    alert(message);
    jeuDemarre = false;
    afficherEcran('ecran-accueil');
});

function demarrerJeu() {
    afficherEcran('ecran-jeu');
    initCanvas();
}

function mettreAJourUI(etat) {
    document.getElementById('score-nord').textContent = etat.scores.nord;
    document.getElementById('score-sud').textContent  = etat.scores.sud;

    if (etat.joueurs) {
        if (etat.joueurs.nord)
            document.getElementById('nom-nord').textContent = etat.joueurs.nord.nom;
        if (etat.joueurs.sud)
            document.getElementById('nom-sud').textContent  = etat.joueurs.sud.nom;
    }

    const indicator = document.getElementById('tour-indicator');
    indicator.className = 'turn-indicator ' + etat.tourActuel;

    if (etat.tourActuel === monCamp) {
        indicator.textContent = 'C est votre tour !';
    } else {
        const nomAdv = etat.tourActuel === 'nord'
            ? (etat.joueurs && etat.joueurs.nord ? etat.joueurs.nord.nom : 'Nord')
            : (etat.joueurs && etat.joueurs.sud  ? etat.joueurs.sud.nom  : 'Sud');
        indicator.textContent = 'Tour de ' + nomAdv + '...';
    }

    if (etat.message) {
        document.getElementById('message-jeu').textContent = etat.message;
    }

    if (etat.termine) {
        setTimeout(() => afficherModalFin(etat), 1500);
    }
}

function afficherModalFin(etat) {
    const modal   = document.getElementById('modal-fin');
    const titre   = document.getElementById('modal-titre');
    const message = document.getElementById('modal-message');

    if (etat.gagnant === 'egalite') {
        titre.textContent   = 'Egalite !';
        message.textContent = 'Score final Nord: ' + etat.scores.nord + ' Sud: ' + etat.scores.sud;
    } else if (etat.gagnant === monCamp) {
        titre.textContent   = 'Vous avez gagne !';
        message.textContent = 'Score: ' + etat.scores[monCamp] + ' graines.';
    } else {
        titre.textContent   = 'Vous avez perdu.';
        message.textContent = 'Score final Nord: ' + etat.scores.nord + ' Sud: ' + etat.scores.sud;
    }

    modal.classList.add('show');
}