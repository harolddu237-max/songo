const CASES_PAR_JOUEUR = 7;
const GRAINES_INITIALES = 5;
const GRAINES_VICTOIRE  = 40;
const GRENIER_SEUIL     = 13;

function creerEtat() {
    return {
        plateau: {
            nord: Array(CASES_PAR_JOUEUR).fill(GRAINES_INITIALES),
            sud:  Array(CASES_PAR_JOUEUR).fill(GRAINES_INITIALES)
        },
        scores: { nord: 0, sud: 0 },
        tourActuel: 'sud',
        termine: false,
        gagnant: null,
        message: ''
    };
}

function adverse(joueur) {
    return joueur === 'nord' ? 'sud' : 'nord';
}

function somme(plateau, joueur) {
    return plateau[joueur].reduce((a, b) => a + b, 0);
}

function estGrenier(graines) {
    return graines > GRENIER_SEUIL;
}

function copierPlateau(plateau) {
    return { nord: [...plateau.nord], sud: [...plateau.sud] };
}

function simulerSemaille(plateau, joueur, index) {
    if (estGrenier(plateau[joueur][index])) {
        return semailleGrenier(copierPlateau(plateau), joueur, index);
    }
    return semailleNormale(copierPlateau(plateau), joueur, index);
}

function semailleNormale(plateau, joueur, index) {
    const adv = adverse(joueur);
    let graines = plateau[joueur][index];
    plateau[joueur][index] = 0;
    const sequence = [];
    for (let i = index + 1; i < CASES_PAR_JOUEUR; i++) sequence.push([joueur, i]);
    for (let i = 0; i < CASES_PAR_JOUEUR; i++)          sequence.push([adv, i]);
    for (let i = 0; i < index; i++)                      sequence.push([joueur, i]);
    let dernierCamp  = joueur;
    let dernierIndex = index;
    for (const [camp, idx] of sequence) {
        if (graines === 0) break;
        plateau[camp][idx]++;
        graines--;
        dernierCamp  = camp;
        dernierIndex = idx;
    }
    return { plateau, dernierCamp, dernierIndex };
}

function semailleGrenier(plateau, joueur, index) {
    const adv = adverse(joueur);
    let graines = plateau[joueur][index];
    plateau[joueur][index] = 0;
    const sequence = [];
    for (let i = index + 1; i < CASES_PAR_JOUEUR; i++) sequence.push([joueur, i]);
    for (let i = 0; i < CASES_PAR_JOUEUR; i++)          sequence.push([adv, i]);
    for (let i = 0; i < index; i++)                      sequence.push([joueur, i]);
    let dernierCamp  = joueur;
    let dernierIndex = index;
    for (const [camp, idx] of sequence) {
        if (graines === 0) break;
        plateau[camp][idx]++;
        graines--;
        dernierCamp  = camp;
        dernierIndex = idx;
    }
    if (graines > 0) {
        for (let i = 0; i < CASES_PAR_JOUEUR && graines > 0; i++) {
            plateau[adv][i]++;
            graines--;
            dernierCamp  = adv;
            dernierIndex = i;
        }
        if (dernierCamp === adv && dernierIndex === 0) {
            return { plateau, dernierCamp: 'grenier_special', dernierIndex: 0, joueur, adv };
        }
    }
    return { plateau, dernierCamp, dernierIndex };
}

function tenterPrise(plateau, joueur, adv, dernierIndex) {
    const valeur = plateau[adv][dernierIndex];
    if (valeur < 2 || valeur > 4) return { plateau, captures: 0 };
    if (dernierIndex === 0)        return { plateau, captures: 0 };
    const plateauTest  = copierPlateau(plateau);
    let   capturesTest = 0;
    capturesTest += plateauTest[adv][dernierIndex];
    plateauTest[adv][dernierIndex] = 0;
    for (let i = dernierIndex - 1; i >= 0; i--) {
        const v = plateauTest[adv][i];
        if (v < 2 || v > 4) break;
        capturesTest += v;
        plateauTest[adv][i] = 0;
    }
    if (somme(plateauTest, adv) === 0) return { plateau, captures: 0 };
    return { plateau: plateauTest, captures: capturesTest };
}

function peutNourrir7(plateau, joueur) {
    const adv = adverse(joueur);
    for (let i = 0; i < CASES_PAR_JOUEUR; i++) {
        if (plateau[joueur][i] === 0) continue;
        const sim = simulerSemaille(plateau, joueur, i);
        if (somme(sim.plateau, adv) >= 7) return { possible: true, index: i };
    }
    let maxDonne = 0, bestIndex = -1;
    for (let i = 0; i < CASES_PAR_JOUEUR; i++) {
        if (plateau[joueur][i] === 0) continue;
        const sim   = simulerSemaille(plateau, joueur, i);
        const donne = somme(sim.plateau, adv);
        if (donne > maxDonne) { maxDonne = donne; bestIndex = i; }
    }
    return { possible: bestIndex >= 0, index: bestIndex, max: maxDonne };
}

function verifierFin(etat) {
    const { plateau, scores } = etat;
    if (scores.nord >= GRAINES_VICTOIRE)
        return { ...etat, termine: true, gagnant: 'nord',
                 message: `Nord gagne avec ${scores.nord} graines !` };
    if (scores.sud >= GRAINES_VICTOIRE)
        return { ...etat, termine: true, gagnant: 'sud',
                 message: `Sud gagne avec ${scores.sud} graines !` };
    const total = somme(plateau, 'nord') + somme(plateau, 'sud');
    if (total < 10) return terminerPartie(etat, 'peu_de_graines');
    if (somme(plateau, etat.tourActuel) === 0) {
        const adv = adverse(etat.tourActuel);
        if (!peutNourrir7(plateau, adv).possible)
            return terminerPartie(etat, 'impossible_nourrir');
    }
    return etat;
}

function terminerPartie(etat, raison) {
    const scores  = { ...etat.scores };
    const plateau = copierPlateau(etat.plateau);
    scores.nord += somme(plateau, 'nord');
    scores.sud  += somme(plateau, 'sud');
    plateau.nord = Array(CASES_PAR_JOUEUR).fill(0);
    plateau.sud  = Array(CASES_PAR_JOUEUR).fill(0);
    let gagnant = 'egalite';
    if (scores.nord > scores.sud) gagnant = 'nord';
    if (scores.sud  > scores.nord) gagnant = 'sud';
    const messages = {
        peu_de_graines:     'Moins de 10 graines — fin de partie !',
        impossible_nourrir: "Impossible de nourrir l'adversaire — fin de partie !"
    };
    return {
        ...etat, plateau, scores, termine: true, gagnant,
        message: (messages[raison] || 'Fin de partie !') +
                 ` Score final — Nord: ${scores.nord}, Sud: ${scores.sud}`
    };
}

function jouerCoup(etat, joueur, index) {
    if (etat.termine)               return { succes: false, message: 'Partie terminée.' };
    if (etat.tourActuel !== joueur) return { succes: false, message: "Ce n'est pas votre tour." };
    if (index < 0 || index >= CASES_PAR_JOUEUR)
        return { succes: false, message: 'Index invalide.' };
    const plateau = copierPlateau(etat.plateau);
    const graines  = plateau[joueur][index];
    if (graines === 0) return { succes: false, message: 'Case vide.' };
    const adv = adverse(joueur);
    if (somme(plateau, adv) === 0) {
        const sim = simulerSemaille(plateau, joueur, index);
        if (somme(sim.plateau, adv) === 0)
            return { succes: false, message: 'Vous devez nourrir le camp adverse !' };
    }
    let resultat;
    if (estGrenier(graines)) {
        resultat = semailleGrenier(copierPlateau(plateau), joueur, index);
    } else {
        resultat = semailleNormale(copierPlateau(plateau), joueur, index);
    }
    let grainsCaptured = 0;
    if (resultat.dernierCamp === adv) {
        const prise = tenterPrise(resultat.plateau, joueur, adv, resultat.dernierIndex);
        grainsCaptured   = prise.captures;
        resultat.plateau = prise.plateau;
    }
    if (resultat.dernierCamp === 'grenier_special') {
        grainsCaptured++;
        resultat.plateau[resultat.adv][0] = Math.max(0, resultat.plateau[resultat.adv][0] - 1);
    }
    const nouveauScore = { ...etat.scores };
    nouveauScore[joueur] += grainsCaptured;
    let nouvelEtat = {
        ...etat,
        plateau:    resultat.plateau,
        scores:     nouveauScore,
        tourActuel: adv,
        message:    grainsCaptured > 0
            ? `${joueur} capture ${grainsCaptured} graine(s) !`
            : 'Semaille effectuée.'
    };
    nouvelEtat = verifierFin(nouvelEtat);
    return { succes: true, etat: nouvelEtat };
}

function coupsLegaux(etat, joueur) {
    const coups = [];
    for (let i = 0; i < CASES_PAR_JOUEUR; i++) {
        if (etat.plateau[joueur][i] > 0) coups.push(i);
    }
    return coups;
}

module.exports = {
    creerEtat, jouerCoup, coupsLegaux,
    copierPlateau, adverse, somme,
    CASES_PAR_JOUEUR, GRAINES_VICTOIRE
};