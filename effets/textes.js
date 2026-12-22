/** Textes traduits des fiches d'effets (le français reste dans effets/<id>/effet.js). */
export const TEXTES = {
  "en": {
    "flou-arriere-plan": {
      "nom": "Blur behind panels",
      "resume": "The background blurs by one pixel and barely darkens behind a panel.",
      "role": "Push the app into the background when a panel or window opens, without a black veil: the context stays in view but no longer draws attention.",
      "usages": [
        "Panel sliding up from the bottom",
        "Confirmation dialog",
        "Command palette (⌘K)"
      ],
      "cout": {
        "repos": "No computation: the blurred background stays cached as long as nothing moves underneath.",
        "actif": "No JavaScript; the compositor handles the 0.28 s transition.",
        "gpu": "A blur filter over the whole background area, recomputed if the background changes (video, animation underneath). Low otherwise."
      },
      "mouvementReduit": "Blur and dimming apply at once, with no transition.",
      "parametres": {
        "flou": "Blur",
        "lumiere": "Brightness (dark)",
        "lumiereClair": "Brightness (sand)",
        "saturation": "Saturation",
        "duree": "Transition duration"
      }
    },
    "profondeur-panneau": {
      "nom": "Depth behind panels",
      "resume": "The panel arrives with a slight bounce and the app recedes behind it.",
      "role": "Give weight to a panel's arrival: it comes forward while the app steps back a hair. Pairs with \"Blur behind panels\".",
      "usages": [
        "Panel sliding up from the bottom",
        "Detail sheet",
        "Multi-step wizard"
      ],
      "cout": {
        "repos": "No computation.",
        "actif": "Transform transitions and a 1.3 s opacity animation, handled by the compositor.",
        "gpu": "The background moves to its own layer while it recedes. Low."
      },
      "mouvementReduit": "The panel appears in 0.15 s with no bounce; the app does not recede.",
      "parametres": {
        "recul": "App recession",
        "duree": "Arrival duration",
        "rebond": "Bounce",
        "bord": "Lit edge",
        "lueur": "Arrival glow"
      }
    },
    "aurore": {
      "nom": "Northern lights",
      "resume": "An aurora rises behind a page title, then stays still.",
      "role": "Give the home screen an identity without constant animation. The aurora rises on opening, ripples a little when the cursor passes, then stops.",
      "usages": [
        "Home screen title",
        "Welcome screen",
        "Header of an introduction page"
      ],
      "cout": {
        "repos": "No computation: the image stays frozen.",
        "actif": "One WebGL image per frame while rising, then a few frames on each cursor movement.",
        "gpu": "Full-screen shader at 55% resolution (5-octave fbm). Medium while rising, none afterwards."
      },
      "mouvementReduit": "The aurora shows directly at full intensity, with no rise or ripple.",
      "parametres": {
        "intensite": "Intensity",
        "levee": "Rise duration",
        "hauteur": "Height",
        "definition": "Render resolution",
        "curseur": "Cursor response",
        "couleurA": "Base of the rays",
        "couleurB": "Middle",
        "couleurC": "Tip"
      }
    },
    "halo-curseur": {
      "nom": "Light under the cursor",
      "resume": "A warm glow follows the cursor over cards and lights up their edge.",
      "role": "Show where you are in a card grid and add texture to flat surfaces, without moving anything.",
      "usages": [
        "Card grid (Home, collections)",
        "List of clickable tiles",
        "Dashboard"
      ],
      "cout": {
        "repos": "No computation while the mouse is still.",
        "actif": "At most one update per frame: cards are measured, then three CSS variables per lit card (not inherited, only the element is recalculated).",
        "gpu": "Two radial-gradient pseudo-elements per lit card. Low."
      },
      "mouvementReduit": "Unchanged: it is a light, nothing moves.",
      "parametres": {
        "portee": "Reach to neighbors",
        "taille": "Glow size",
        "fond": "Glow on the card",
        "force": "Edge brightness",
        "bord": "Edge color"
      }
    },
    "relief-cartes": {
      "nom": "Tilting cards",
      "resume": "The hovered card tilts toward the cursor, then springs back.",
      "role": "Make a card feel tangible under the mouse, like an object you could pick up. Keep it for illustrated cards (collections, games), subtle elsewhere.",
      "usages": [
        "Collection cards with a banner",
        "Game selection",
        "Gallery thumbnails"
      ],
      "cout": {
        "repos": "No computation.",
        "actif": "One measurement and two to four CSS variables per frame, on the hovered card only.",
        "gpu": "One composited layer per card (will-change: transform). Low; plan for memory if the grid holds hundreds of cards."
      },
      "mouvementReduit": "No tilt or slide: cards stay flat.",
      "parametres": {
        "angle": "Maximum tilt",
        "perspective": "Perspective",
        "retour": "Spring duration",
        "parallaxe": "Image slide",
        "ombre": "Drop shadow"
      }
    },
    "braise-bouton": {
      "nom": "Embers on the main button",
      "resume": "A sheen crosses the button on hover, sparks fly on click.",
      "role": "Celebrate an app's main action (launch the game, publish, export) with a brief reward, once per click.",
      "usages": [
        "Main button of a launcher",
        "\"Launch\" or \"Export\" button",
        "Final step of a wizard"
      ],
      "cout": {
        "repos": "None: no canvas, no active listener apart from the click.",
        "actif": "About one second of full-screen 2D canvas after each click (46 sparks, one radial gradient each).",
        "gpu": "Low and brief; the canvas is removed after the last spark."
      },
      "mouvementReduit": "The button lights up on click, with no sheen or sparks.",
      "parametres": {
        "nombre": "Sparks",
        "vie": "Lifetime",
        "elan": "Burst speed",
        "gravite": "Gravity",
        "reflet": "Hover sheen"
      }
    },
    "entree-cascade": {
      "nom": "Cascading page entrance",
      "resume": "The title, then the cards, rise into place when a page opens.",
      "role": "Show a page's reading order as it opens: title first, then the cards in order. Once only, then everything is still.",
      "usages": [
        "Page change",
        "Arrival of a result list",
        "First display of a dashboard"
      ],
      "cout": {
        "repos": "No computation.",
        "actif": "One CSS animation per element, played once (about 0.6 s overall).",
        "gpu": "Compositing during the entrance only. Low."
      },
      "mouvementReduit": "The page appears at once, with no rise.",
      "parametres": {
        "pas": "Delay between cards",
        "distance": "Travel distance",
        "duree": "Duration",
        "plafond": "Maximum staggered cards"
      }
    },
    "grain-mat": {
      "nom": "Matte grain",
      "resume": "A very fine, still grain on surfaces, like matte paper.",
      "role": "Take the \"screen\" look off large dark or sand flat areas, without animating anything. Barely visible, felt more than seen.",
      "usages": [
        "Backgrounds and sidebars",
        "Cards and panels",
        "Reading pages"
      ],
      "cout": {
        "repos": "No computation: a fixed, repeated image.",
        "actif": "The texture is computed once on mount (180 × 180 px, under 5 ms).",
        "gpu": "One extra image layer per surface. Negligible."
      },
      "mouvementReduit": "Unchanged: nothing moves.",
      "parametres": {
        "force": "Grain strength",
        "taille": "Pattern size"
      }
    }
  },
  "es": {
    "flou-arriere-plan": {
      "nom": "Desenfoque tras los paneles",
      "resume": "El fondo se desenfoca un píxel y se oscurece apenas detrás de un panel.",
      "role": "Dejar la app en segundo plano cuando se abre un panel o una ventana, sin velo negro: el contexto sigue a la vista, pero ya no llama la atención.",
      "usages": [
        "Panel que sube desde abajo",
        "Ventana de confirmación",
        "Paleta de comandos (⌘K)"
      ],
      "cout": {
        "repos": "Ningún cálculo: el fondo desenfocado queda en caché mientras nada se mueva debajo.",
        "actif": "Sin código JavaScript; el compositor realiza la transición de 0,28 s.",
        "gpu": "Un filtro de desenfoque en toda la zona de fondo, recalculado si el fondo cambia (vídeo, animación debajo). Bajo en caso contrario."
      },
      "mouvementReduit": "El desenfoque y el oscurecimiento se aplican de golpe, sin transición.",
      "parametres": {
        "flou": "Desenfoque",
        "lumiere": "Brillo (oscuro)",
        "lumiereClair": "Brillo (arena)",
        "saturation": "Saturación",
        "duree": "Duración de la transición"
      }
    },
    "profondeur-panneau": {
      "nom": "Profundidad tras los paneles",
      "resume": "El panel llega con un ligero rebote y la app retrocede detrás.",
      "role": "Dar peso a la llegada de un panel: pasa al frente y la app se aparta apenas. Se combina con «Desenfoque tras los paneles».",
      "usages": [
        "Panel que sube desde abajo",
        "Ficha de detalle",
        "Asistente en varios pasos"
      ],
      "cout": {
        "repos": "Ningún cálculo.",
        "actif": "Transiciones de transform y una animación de opacidad de 1,3 s, a cargo del compositor.",
        "gpu": "El fondo pasa a su propia capa mientras retrocede. Bajo."
      },
      "mouvementReduit": "El panel aparece en 0,15 s sin rebote; la app no retrocede.",
      "parametres": {
        "recul": "Retroceso de la app",
        "duree": "Duración de la llegada",
        "rebond": "Rebote",
        "bord": "Borde iluminado",
        "lueur": "Destello de llegada"
      }
    },
    "aurore": {
      "nom": "Aurora boreal",
      "resume": "Una aurora se alza detrás del título de una página y luego queda inmóvil.",
      "role": "Dar identidad a la pantalla de inicio sin animar nada de forma continua. La aurora se alza al abrir, ondula un poco cuando pasa el cursor y luego se detiene.",
      "usages": [
        "Título de la pantalla de inicio",
        "Pantalla de bienvenida",
        "Cabecera de una página de presentación"
      ],
      "cout": {
        "repos": "Ningún cálculo: la imagen queda fija.",
        "actif": "Una imagen WebGL por fotograma mientras se alza y unos pocos fotogramas con cada movimiento del cursor.",
        "gpu": "Shader a pantalla completa al 55 % de la resolución (fbm de 5 octavas). Medio mientras se alza, nulo después."
      },
      "mouvementReduit": "La aurora aparece directamente a plena intensidad, sin alzarse ni ondular.",
      "parametres": {
        "intensite": "Intensidad",
        "levee": "Duración de la subida",
        "hauteur": "Altura",
        "definition": "Resolución del cálculo",
        "curseur": "Reacción al cursor",
        "couleurA": "Base de los rayos",
        "couleurB": "Centro",
        "couleurC": "Punta"
      }
    },
    "halo-curseur": {
      "nom": "Luz bajo el cursor",
      "resume": "Un resplandor cálido sigue al cursor sobre las tarjetas e ilumina su borde.",
      "role": "Mostrar dónde estás en una cuadrícula de tarjetas y dar textura a las superficies planas, sin desplazar nada.",
      "usages": [
        "Cuadrícula de tarjetas (Inicio, colecciones)",
        "Lista de mosaicos pulsables",
        "Panel de control"
      ],
      "cout": {
        "repos": "Ningún cálculo mientras el ratón no se mueva.",
        "actif": "Como máximo una actualización por fotograma: se miden las tarjetas y luego tres variables CSS por tarjeta iluminada (no heredadas, solo se recalcula el elemento).",
        "gpu": "Dos pseudoelementos con degradado radial por tarjeta iluminada. Bajo."
      },
      "mouvementReduit": "Sin cambios: es una luz, nada se mueve.",
      "parametres": {
        "portee": "Alcance a las vecinas",
        "taille": "Tamaño del resplandor",
        "fond": "Resplandor en la tarjeta",
        "force": "Intensidad del borde",
        "bord": "Color del borde"
      }
    },
    "relief-cartes": {
      "nom": "Tarjetas en relieve",
      "resume": "La tarjeta bajo el cursor se inclina hacia él y vuelve como un resorte.",
      "role": "Hacer que una tarjeta se sienta tangible bajo el ratón, como un objeto que se puede coger. Para tarjetas ilustradas (colecciones, juegos), discreto en otros casos.",
      "usages": [
        "Tarjetas de colección con banner",
        "Selección de juego",
        "Miniaturas de una galería"
      ],
      "cout": {
        "repos": "Ningún cálculo.",
        "actif": "Una medición y de dos a cuatro variables CSS por fotograma, solo en la tarjeta bajo el cursor.",
        "gpu": "Composición de una capa por tarjeta (will-change: transform). Bajo; prever memoria si la cuadrícula tiene cientos de tarjetas."
      },
      "mouvementReduit": "Sin inclinación ni deslizamiento: las tarjetas quedan planas.",
      "parametres": {
        "angle": "Inclinación máxima",
        "perspective": "Perspectiva",
        "retour": "Duración del resorte",
        "parallaxe": "Deslizamiento de la imagen",
        "ombre": "Sombra proyectada"
      }
    },
    "braise-bouton": {
      "nom": "Brasas en el botón principal",
      "resume": "Un reflejo cruza el botón al pasar el cursor y saltan chispas al hacer clic.",
      "role": "Celebrar la acción principal de una app (lanzar el juego, publicar, exportar) con una recompensa breve, una sola vez por clic.",
      "usages": [
        "Botón principal de un lanzador",
        "Botón «Lanzar» o «Exportar»",
        "Validación final de un asistente"
      ],
      "cout": {
        "repos": "Ninguno: sin canvas ni escuchas activas fuera del clic.",
        "actif": "Cerca de un segundo de canvas 2D a pantalla completa tras cada clic (46 chispas, un degradado radial cada una).",
        "gpu": "Bajo y breve; el canvas se elimina tras la última chispa."
      },
      "mouvementReduit": "El botón se ilumina al hacer clic, sin reflejo ni chispas.",
      "parametres": {
        "nombre": "Chispas",
        "vie": "Duración de vida",
        "elan": "Impulso",
        "gravite": "Gravedad",
        "reflet": "Reflejo al pasar el cursor"
      }
    },
    "entree-cascade": {
      "nom": "Entrada de páginas en cascada",
      "resume": "El título y después las tarjetas suben a su sitio al abrirse una página.",
      "role": "Mostrar el orden de lectura de una página al abrirla: primero el título y luego las tarjetas en orden. Una sola vez, después todo queda quieto.",
      "usages": [
        "Cambio de página",
        "Llegada de una lista de resultados",
        "Primera visualización de un panel de control"
      ],
      "cout": {
        "repos": "Ningún cálculo.",
        "actif": "Una animación CSS por elemento, una sola vez (unos 0,6 s en total).",
        "gpu": "Composición solo durante la entrada. Bajo."
      },
      "mouvementReduit": "La página aparece de golpe, sin subida.",
      "parametres": {
        "pas": "Intervalo entre tarjetas",
        "distance": "Distancia recorrida",
        "duree": "Duración",
        "plafond": "Máximo de tarjetas escalonadas"
      }
    },
    "grain-mat": {
      "nom": "Grano mate",
      "resume": "Un grano muy fino e inmóvil sobre las superficies, como papel mate.",
      "role": "Quitar el aspecto de «pantalla» a las grandes zonas lisas oscuras o arena, sin animar nada. Apenas visible, se siente más de lo que se ve.",
      "usages": [
        "Fondos y barras laterales",
        "Tarjetas y paneles",
        "Páginas de lectura"
      ],
      "cout": {
        "repos": "Ningún cálculo: una imagen fija repetida.",
        "actif": "La textura se calcula una sola vez al montar (180 × 180 px, menos de 5 ms).",
        "gpu": "Una capa de imagen más por superficie. Insignificante."
      },
      "mouvementReduit": "Sin cambios: nada se mueve.",
      "parametres": {
        "force": "Intensidad del grano",
        "taille": "Tamaño del motivo"
      }
    }
  },
  "it": {
    "flou-arriere-plan": {
      "nom": "Sfocatura dietro i pannelli",
      "resume": "Lo sfondo si sfoca di un pixel e si scurisce appena dietro un pannello.",
      "role": "Portare l'app in secondo piano quando si apre un pannello o una finestra, senza velo nero: il contesto resta visibile ma non attira più l'attenzione.",
      "usages": [
        "Pannello che sale dal basso",
        "Finestra di conferma",
        "Palette dei comandi (⌘K)"
      ],
      "cout": {
        "repos": "Nessun calcolo: lo sfondo sfocato resta in cache finché nulla si muove sotto.",
        "actif": "Nessun codice JavaScript; la transizione di 0,28 s è gestita dal compositor.",
        "gpu": "Un filtro di sfocatura su tutta l'area di sfondo, ricalcolato se lo sfondo cambia (video, animazione sotto). Basso altrimenti."
      },
      "mouvementReduit": "Sfocatura e oscuramento si applicano subito, senza transizione.",
      "parametres": {
        "flou": "Sfocatura",
        "lumiere": "Luminosità (scuro)",
        "lumiereClair": "Luminosità (sabbia)",
        "saturation": "Saturazione",
        "duree": "Durata della transizione"
      }
    },
    "profondeur-panneau": {
      "nom": "Profondità dietro i pannelli",
      "resume": "Il pannello arriva con un lieve rimbalzo e l'app arretra dietro di lui.",
      "role": "Dare peso all'arrivo di un pannello: viene avanti e l'app si ritrae di poco. Si abbina a «Sfocatura dietro i pannelli».",
      "usages": [
        "Pannello che sale dal basso",
        "Scheda di dettaglio",
        "Procedura guidata in più passaggi"
      ],
      "cout": {
        "repos": "Nessun calcolo.",
        "actif": "Transizioni di transform e un'animazione di opacità di 1,3 s, gestite dal compositor.",
        "gpu": "Lo sfondo passa su un proprio livello mentre arretra. Basso."
      },
      "mouvementReduit": "Il pannello compare in 0,15 s senza rimbalzo; l'app non arretra.",
      "parametres": {
        "recul": "Arretramento dell'app",
        "duree": "Durata dell'arrivo",
        "rebond": "Rimbalzo",
        "bord": "Bordo illuminato",
        "lueur": "Bagliore d'arrivo"
      }
    },
    "aurore": {
      "nom": "Aurora boreale",
      "resume": "Un'aurora si leva dietro il titolo di una pagina, poi resta immobile.",
      "role": "Dare un'identità alla schermata iniziale senza animazioni continue. L'aurora si leva all'apertura, ondeggia un po' al passaggio del cursore, poi si ferma.",
      "usages": [
        "Titolo della schermata iniziale",
        "Schermata di benvenuto",
        "Intestazione di una pagina di presentazione"
      ],
      "cout": {
        "repos": "Nessun calcolo: l'immagine resta ferma.",
        "actif": "Un'immagine WebGL per fotogramma durante la levata, poi pochi fotogrammi a ogni movimento del cursore.",
        "gpu": "Shader a schermo intero al 55 % della risoluzione (fbm a 5 ottave). Medio durante la levata, nullo dopo."
      },
      "mouvementReduit": "L'aurora appare subito a piena intensità, senza levata né ondeggiamento.",
      "parametres": {
        "intensite": "Intensità",
        "levee": "Durata della levata",
        "hauteur": "Altezza",
        "definition": "Risoluzione di calcolo",
        "curseur": "Reazione al cursore",
        "couleurA": "Base dei raggi",
        "couleurB": "Centro",
        "couleurC": "Punta"
      }
    },
    "halo-curseur": {
      "nom": "Luce sotto il cursore",
      "resume": "Un bagliore caldo segue il cursore sulle schede e ne accende il bordo.",
      "role": "Mostrare dove ci si trova in una griglia di schede e dare materia alle superfici piatte, senza spostare nulla.",
      "usages": [
        "Griglia di schede (Home, raccolte)",
        "Elenco di riquadri cliccabili",
        "Cruscotto"
      ],
      "cout": {
        "repos": "Nessun calcolo finché il mouse è fermo.",
        "actif": "Al massimo un aggiornamento per fotogramma: misura delle schede, poi tre variabili CSS per scheda accesa (non ereditate, si ricalcola solo l'elemento).",
        "gpu": "Due pseudo-elementi con gradiente radiale per scheda accesa. Basso."
      },
      "mouvementReduit": "Invariato: è una luce, nulla si muove.",
      "parametres": {
        "portee": "Portata sulle vicine",
        "taille": "Dimensione del bagliore",
        "fond": "Bagliore sulla scheda",
        "force": "Intensità del bordo",
        "bord": "Colore del bordo"
      }
    },
    "relief-cartes": {
      "nom": "Schede in rilievo",
      "resume": "La scheda sotto il cursore si inclina verso di esso, poi torna con un effetto molla.",
      "role": "Rendere una scheda tangibile sotto il mouse, come un oggetto da prendere in mano. Da riservare alle schede illustrate (raccolte, giochi), discreto altrove.",
      "usages": [
        "Schede di raccolta con banner",
        "Scelta di un gioco",
        "Miniature di una galleria"
      ],
      "cout": {
        "repos": "Nessun calcolo.",
        "actif": "Una misura e da due a quattro variabili CSS per fotogramma, solo sulla scheda sotto il cursore.",
        "gpu": "Composizione di un livello per scheda (will-change: transform). Basso; prevedere la memoria se la griglia conta centinaia di schede."
      },
      "mouvementReduit": "Nessuna inclinazione né scorrimento: le schede restano piatte.",
      "parametres": {
        "angle": "Inclinazione massima",
        "perspective": "Prospettiva",
        "retour": "Durata della molla",
        "parallaxe": "Scorrimento dell'immagine",
        "ombre": "Ombra proiettata"
      }
    },
    "braise-bouton": {
      "nom": "Braci sul pulsante principale",
      "resume": "Un riflesso attraversa il pulsante al passaggio del cursore, scintille al clic.",
      "role": "Salutare l'azione principale di un'app (avviare il gioco, pubblicare, esportare) con una breve ricompensa, una sola volta per clic.",
      "usages": [
        "Pulsante principale di un launcher",
        "Pulsante «Avvia» o «Esporta»",
        "Conferma finale di una procedura guidata"
      ],
      "cout": {
        "repos": "Nessuno: nessun canvas, nessun listener attivo al di fuori del clic.",
        "actif": "Circa un secondo di canvas 2D a schermo intero dopo ogni clic (46 scintille, un gradiente radiale ciascuna).",
        "gpu": "Basso e breve; il canvas viene rimosso dopo l'ultima scintilla."
      },
      "mouvementReduit": "Il pulsante si accende al clic, senza riflesso né scintille.",
      "parametres": {
        "nombre": "Scintille",
        "vie": "Durata di vita",
        "elan": "Slancio",
        "gravite": "Gravità",
        "reflet": "Riflesso al passaggio"
      }
    },
    "entree-cascade": {
      "nom": "Ingresso a cascata delle pagine",
      "resume": "Il titolo e poi le schede salgono al loro posto quando si apre una pagina.",
      "role": "Mostrare l'ordine di lettura di una pagina all'apertura: prima il titolo, poi le schede in ordine. Una sola volta, poi tutto è fermo.",
      "usages": [
        "Cambio di pagina",
        "Arrivo di un elenco di risultati",
        "Prima visualizzazione di un cruscotto"
      ],
      "cout": {
        "repos": "Nessun calcolo.",
        "actif": "Un'animazione CSS per elemento, una sola volta (circa 0,6 s in tutto).",
        "gpu": "Composizione solo durante l'ingresso. Basso."
      },
      "mouvementReduit": "La pagina appare subito, senza salita.",
      "parametres": {
        "pas": "Intervallo tra le schede",
        "distance": "Distanza percorsa",
        "duree": "Durata",
        "plafond": "Massimo di schede sfalsate"
      }
    },
    "grain-mat": {
      "nom": "Grana opaca",
      "resume": "Una grana finissima e immobile sulle superfici, come carta opaca.",
      "role": "Togliere l'aspetto «da schermo» alle grandi campiture scure o sabbia, senza animare nulla. Appena visibile, si percepisce più di quanto si veda.",
      "usages": [
        "Sfondi e barre laterali",
        "Schede e pannelli",
        "Pagine di lettura"
      ],
      "cout": {
        "repos": "Nessun calcolo: un'immagine fissa ripetuta.",
        "actif": "La texture viene calcolata una sola volta al montaggio (180 × 180 px, meno di 5 ms).",
        "gpu": "Un livello immagine in più per superficie. Trascurabile."
      },
      "mouvementReduit": "Invariato: nulla si muove.",
      "parametres": {
        "force": "Intensità della grana",
        "taille": "Dimensione del motivo"
      }
    }
  }
};
