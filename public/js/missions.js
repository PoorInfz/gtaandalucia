// Historia y carreras. Pasos: go (llegar), steal (coger vehículo), kill (tumbar a la banda), lose (despistar), pick (recoger).
export const MISSIONS = [
  { id: 'aceite', who: 'Tía Remedios', at: ['Sevilla', 1, 1], name: 'Oro líquido', pay: 600, intro: 'Niño, me han dejado una Cortijera cargada de aceite al lado de las Setas. Tráemela al cortijo, cerca de Écija, y no me rompas ni una garrafa.',
    steps: [{ t: 'steal', at: ['Sevilla', 0, -3], veh: 'cortijera', txt: 'Coge la Cortijera del aceite' }, { t: 'go', site: 'Cortijo de la Tía Remedios', time: 300, veh: 1, txt: 'Lleva el aceite al cortijo de la Tía Remedios' }] },
  { id: 'patio', who: 'Tía Remedios', at: ['Écija', 0, 1], name: 'Macetas a la fuga', pay: 900, intro: 'Los Pelaos me han robado las macetas para el concurso de patios de Córdoba. Las están soltando por la ciudad: recógelas todas antes de que se marchiten.',
    steps: [{ t: 'go', at: ['Córdoba', -1, 1], txt: 'Ve a Córdoba' }, { t: 'pick', city: 'Córdoba', n: 6, time: 210, txt: 'Recoge las macetas robadas' }] },
  { id: 'pelaos', who: 'El Chispa', at: ['Córdoba', 1, 1], name: 'Los Pelaos', pay: 1300, intro: 'Me llaman el Chispa. Los Pelaos se han hecho fuertes en las ruinas de Medina Azahara y espantan a los turistas. Tú pareces de los que saben convencer.',
    steps: [{ t: 'kill', site: 'Medina Azahara', n: 5, txt: 'Echa a los Pelaos de Medina Azahara' }, { t: 'lose', txt: 'Despista a la patrulla' }] },
  { id: 'levante', who: 'Doña Levante', at: ['Cádiz', 0, 0], name: 'Con el viento de cara', pay: 1700, intro: 'Quiero el Levante GT de un notario de Jerez. Está aparcado cerca de la bodega. Tráemelo al faro de Trafalgar mientras siga caliente el motor.',
    steps: [{ t: 'steal', at: ['Jerez', 0, 1], veh: 'levante', txt: 'Róbale el Levante GT al notario', heat: 2 }, { t: 'lose', txt: 'Despista a la patrulla' }, { t: 'go', site: 'Faro de Trafalgar', veh: 1, txt: 'Lleva el coche al faro de Trafalgar' }] },
  { id: 'espeto', who: 'Paco el Espeto', at: ['Málaga', 0, 1], name: 'Sardinas en hora punta', pay: 1500, intro: 'Tengo tres chiringuitos sin sardinas y es domingo. Málaga, Nerja y Motril, por ese orden. Si llegan tibias, no cobras.',
    steps: [{ t: 'go', at: ['Málaga', 2, 1], time: 60, txt: 'Entrega en el chiringuito de Málaga' }, { t: 'go', at: ['Nerja', 0, 0], time: 140, txt: 'Entrega en Nerja' }, { t: 'go', at: ['Motril', 0, 0], time: 110, txt: 'Entrega en Motril' }] },
  { id: 'nieve', who: 'La Zoraida', at: ['Granada', 1, 1], name: 'Una noche en el observatorio', pay: 2200, intro: 'En el observatorio de Sierra Nevada guardan una lente que perteneció a mi abuela. Los Pelaos llegaron antes. Sube, recupérala y baja sin que te sigan.',
    steps: [{ t: 'kill', site: 'Observatorio de Sierra Nevada', n: 6, txt: 'Sube al observatorio y despeja a los Pelaos' }, { t: 'go', at: ['Capileira', 0, 0], time: 260, txt: 'Lleva la lente a Capileira' }] },
  { id: 'western', who: 'El Director', at: ['Almería', 0, 0], name: 'Última toma', pay: 2600, intro: 'Ruedo un wéstern en Tabernas y los especialistas se han amotinado con munición de verdad. Necesito que la escena final salga… convincente.',
    steps: [{ t: 'kill', site: 'Poblado del Oeste', n: 8, txt: 'Reduce a los especialistas en el Poblado del Oeste' }, { t: 'steal', at: ['Tabernas', 0, 1], veh: 'mulo', txt: 'Coge el tractor de atrezo' }, { t: 'go', site: 'Poblado del Oeste', veh: 1, txt: 'Lleva el tractor al plató' }] },
  { id: 'final', who: 'Tía Remedios', at: ['Sevilla', 2, 0], name: 'El cabecilla de los Pelaos', pay: 6000, need: 6, intro: 'Se acabó. El Pelao Mayor está en la Alhambra con toda su gente. Termina esto, cruza media Andalucía y vente al Rocío, que lo celebramos.',
    steps: [{ t: 'kill', site: 'La Alhambra', n: 10, txt: 'Acaba con el Pelao Mayor en la Alhambra' }, { t: 'lose', txt: 'Despista a la patrulla', heat: 4 }, { t: 'go', at: ['El Rocío', 0, 1], txt: 'Celebra la victoria en El Rocío' }] },
];
export const RACES = [
  { name: 'Ruta del Guadalquivir', path: ['Sevilla', 'Carmona', 'Écija', 'Córdoba'], at: ['Sevilla', 3, -4], pay: 1500 },
  { name: 'Costa del Sol exprés', path: ['Málaga', 'Marbella', 'Algeciras'], at: ['Málaga', -2, 1], pay: 1500 },
  { name: 'Curvas de Ronda', path: ['Arcos', 'Ronda', 'Marbella'], at: ['Arcos', 1, 0], pay: 1600 },
  { name: 'Rally del desierto', path: ['Guadix', 'Tabernas', 'Almería'], at: ['Guadix', 1, 0], pay: 1700 },
  { name: 'Mar de olivos', path: ['Jaén', 'Linares', 'Úbeda', 'Cazorla'], at: ['Jaén', 1, 1], pay: 1500 },
];
