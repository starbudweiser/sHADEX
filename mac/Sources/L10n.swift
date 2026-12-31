import Foundation

/// Textes de la coque (menus, À propos, erreurs) : français, anglais, espagnol, italien.
enum Langue {
    static let codes = ["fr", "en", "es", "it"]
    static var choisie: String {
        let c = (Donnees.shared.prefs["langue"] as? String) ?? String((Locale.preferredLanguages.first ?? "en").prefix(2))
        return codes.contains(c) ? c : "en"
    }
}

private let textes: [String: [String]] = [
    "about.menu": ["À propos de sHADEX", "About sHADEX", "Acerca de sHADEX", "Informazioni su sHADEX"],
    "about.version": ["Version %@ (%@)", "Version %@ (%@)", "Versión %@ (%@)", "Versione %@ (%@)"],
    "about.tagline": ["Essayer, régler et réutiliser des effets d'interface.", "Try, tune and reuse interface effects.", "Probar, ajustar y reutilizar efectos de interfaz.", "Provare, regolare e riusare effetti di interfaccia."],
    "about.authors": ["DESKTOP MAC TOOLKIT", "DESKTOP MAC TOOLKIT", "DESKTOP MAC TOOLKIT", "DESKTOP MAC TOOLKIT"],
    "about.license": ["© 2026 starbudweiser", "© 2026 starbudweiser", "© 2026 starbudweiser", "© 2026 starbudweiser"],
    "about.disclaimer": ["Fourni tel quel, sans garantie.", "Provided as is, without warranty.", "Se ofrece tal cual, sin garantía.", "Fornito così com'è, senza garanzia."],
    "about.credit": ["Police Atkinson Hyperlegible Next © Braille Institute.", "Atkinson Hyperlegible Next font © Braille Institute.", "Fuente Atkinson Hyperlegible Next © Braille Institute.", "Carattere Atkinson Hyperlegible Next © Braille Institute."],
    "about.support": ["Soutenir le projet", "Support the project", "Apoyar el proyecto", "Sostieni il progetto"],
    "menu.maj": ["Rechercher les mises à jour…", "Check for Updates…", "Buscar actualizaciones…", "Cerca aggiornamenti…"],
    "menu.reglages": ["Réglages…", "Settings…", "Ajustes…", "Impostazioni…"],
    "menu.masquer": ["Masquer sHADEX", "Hide sHADEX", "Ocultar sHADEX", "Nascondi sHADEX"],
    "menu.quitter": ["Quitter sHADEX", "Quit sHADEX", "Salir de sHADEX", "Esci da sHADEX"],
    "menu.edition": ["Édition", "Edit", "Edición", "Modifica"],
    "menu.annuler": ["Annuler", "Undo", "Deshacer", "Annulla"],
    "menu.retablir": ["Rétablir", "Redo", "Rehacer", "Ripeti"],
    "menu.couper": ["Couper", "Cut", "Cortar", "Taglia"],
    "menu.copier": ["Copier", "Copy", "Copiar", "Copia"],
    "menu.coller": ["Coller", "Paste", "Pegar", "Incolla"],
    "menu.tout": ["Tout sélectionner", "Select All", "Seleccionar todo", "Seleziona tutto"],
    "menu.presentation": ["Présentation", "View", "Visualización", "Vista"],
    "menu.plus": ["Agrandir", "Zoom In", "Ampliar", "Ingrandisci"],
    "menu.moins": ["Réduire", "Zoom Out", "Reducir", "Riduci"],
    "menu.reel": ["Taille réelle", "Actual Size", "Tamaño real", "Dimensioni reali"],
    "menu.fenetre": ["Fenêtre", "Window", "Ventana", "Finestra"],
    "menu.reduire": ["Placer dans le Dock", "Minimize", "Minimizar", "Contrai"],
    "menu.fermer": ["Fermer", "Close", "Cerrar", "Chiudi"],
    "choisir.appli": ["Choisissez le dossier du projet de l'appli cible.", "Choose the project folder of the target app.", "Elige la carpeta del proyecto de la app de destino.", "Scegli la cartella del progetto dell'app di destinazione."],
    "choisir.bouton": ["Ajouter", "Add", "Añadir", "Aggiungi"],
    "enregistrer.dossier": ["Un dossier « %@ » sera créé à cet endroit.", "A “%@” folder will be created here.", "Se creará una carpeta «%@» en este lugar.", "Qui verrà creata una cartella «%@»."],
    "enregistrer.bouton": ["Enregistrer ici", "Save Here", "Guardar aquí", "Salva qui"],
    "demande.ajout": ["Ajoute l'effet « %@ » (%@) dans %@.", "Add the “%@” effect (%@) to %@.", "Añade el efecto «%@» (%@) a %@.", "Aggiungi l'effetto «%@» (%@) a %@."],
    "demande.pour": ["Pour : %@.", "For: %@.", "Para: %@.", "Per: %@."],
    "demande.reglages": ["Réglages : %@", "Settings: %@", "Ajustes: %@", "Impostazioni: %@"],
    // nom de la langue inséré dans la consigne (en français) donnée à l'agent
    "agent.langue": ["français", "anglais", "espagnol", "italien"],
    "err.trop": ["Le projet est trop volumineux pour une copie de travail (plus de 500 Mo hors dépendances).", "The project is too large for a working copy (over 500 MB excluding dependencies).", "El proyecto es demasiado grande para una copia de trabajo (más de 500 MB sin dependencias).", "Il progetto è troppo grande per una copia di lavoro (oltre 500 MB senza dipendenze)."],
    "err.change": ["Un fichier a changé dans le projet depuis la proposition. Rien n'a été modifié : relancez la demande.", "A file changed in the project since the proposal. Nothing was modified: send the request again.", "Un archivo cambió en el proyecto desde la propuesta. No se modificó nada: repite la petición.", "Un file è cambiato nel progetto dopo la proposta. Nulla è stato modificato: ripeti la richiesta."],
    "err.occupe": ["Une demande est déjà en cours.", "A request is already running.", "Ya hay una petición en curso.", "Una richiesta è già in corso."],
    "err.retouche": ["%@ a été modifié depuis. Rien n'a été rétabli ; les fichiers d'origine sont dans %@.", "%@ was changed since. Nothing was restored; the original files are in %@.", "%@ se modificó después. No se restauró nada; los originales están en %@.", "%@ è stato modificato in seguito. Nulla è stato ripristinato; gli originali sono in %@."],
    "err.retablir": ["Tous les fichiers n'ont pas pu être rétablis. Les originaux sont dans %@.", "Not every file could be restored. The originals are in %@.", "No se pudieron restaurar todos los archivos. Los originales están en %@.", "Non è stato possibile ripristinare tutti i file. Gli originali sono in %@."],
    "err.agent": ["L'agent s'est arrêté avec une erreur.", "The agent stopped with an error.", "El agente se detuvo con un error.", "L'agente si è fermato con un errore."],
]

func L(_ cle: String, _ args: CVarArg...) -> String {
    let i = Langue.codes.firstIndex(of: Langue.choisie) ?? 0
    let format = textes[cle]?[i] ?? cle
    return args.isEmpty ? format : String(format: format, arguments: args)
}
