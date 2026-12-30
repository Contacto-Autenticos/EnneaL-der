export const getBienestarLevel = (total) => {
  if (total >= 84 && total <= 151) return 1;
  if (total >= 152 && total <= 218) return 2;
  if (total >= 219 && total <= 285) return 3;
  if (total >= 286 && total <= 352) return 4;
  return 5;
};

export const BIENESTAR_LEVELS = [
  {
    level: 1,
    name: 'Supervivencia',
    color: '#dc2626',
    range: '84 a 151',
    status: 'Supervivencia: Alto riesgo de agotamiento o crisis en múltiples áreas. Urge intervención.',
  },
  {
    level: 2,
    name: 'Inestabilidad',
    color: '#ea580c',
    range: '152 a 218',
    status: 'Inestabilidad: Se vive de forma reactiva. Hay esfuerzos aislados, pero falta estructura.',
  },
  {
    level: 3,
    name: 'Funcional',
    color: '#c9a227',
    range: '219 a 285',
    status: 'Funcional: La vida "funciona", pero hay áreas grises que frenan el potencial real.',
  },
  {
    level: 4,
    name: 'Desarrollo',
    color: '#16a34a',
    range: '286 a 352',
    status: 'Desarrollo: Existe equilibrio y consciencia. El usuario tiene el control de su crecimiento.',
  },
  {
    level: 5,
    name: 'Plenitud',
    color: '#2563eb',
    range: '353 a 420',
    status: 'Plenitud: Alta coherencia y maestría personal. Los dominios se potencian entre sí.',
  },
];

export const LEVEL_READINGS = {
  1: {
    title: 'Nivel 1: Supervivencia',
    color: '#dc2626',
    subtitle: '“Es momento de parar y respirar”',
    paragraphs: [
      'Hay momentos en los que uno siente que no está avanzando, sino tratando de sostener todo al mismo tiempo.',
      'Cuando miras este resultado desde ese lugar, empieza a tener sentido. No es que no puedas, es que vienes cargando más de lo que tu estructura hoy alcanza a sostener. Se acumulan cosas, se aplazan decisiones, se responde a lo urgente y poco a poco lo importante va quedando en segundo plano.',
      'Eso, con el tiempo, pasa factura. No siempre de golpe, a veces de forma silenciosa. Menos energía, menos claridad, más ruido interno.',
      'Y ahí suele aparecer una trampa: intentar resolverlo haciendo más. Pero en este punto, hacer más de lo mismo no cambia nada. Lo que cambia las cosas es detenerte lo suficiente para entender qué estás sosteniendo y por qué lo sigues sosteniendo así.',
    ],
    step: 'Tu siguiente paso: Agenda una sesión de priorización inmediata con un profesional que pueda acompañarte en el proceso. El objetivo es estabilizar las fugas de energía antes de intentar avanzar.',
  },
  2: {
    title: 'Nivel 2: Inestabilidad',
    color: '#ea580c',
    subtitle: '“Salir del modo reactivo”',
    paragraphs: [
      'Seguramente no estás quieto. Haces cosas, te mueves, intentas avanzar.',
      'El tema es que cuando miras con un poco más de calma, notas que ese avance no siempre se sostiene. Hay días en los que todo fluye y otros en los que parece que empiezas de nuevo. Como si algo se desordenara en el camino.',
      'No es falta de ganas. Tampoco de capacidad.',
      'Tiene más que ver con cómo estás organizando lo que haces y desde dónde lo estás haciendo. Sin una estructura clara, la energía se dispersa, las decisiones pierden fuerza y lo que comienzas no termina de consolidarse.',
      'Por eso la sensación se repite: mucho esfuerzo, poco resultado acumulado.',
      'Aquí el punto no es acelerar. Es ordenar. Porque cuando eso pasa, lo que hoy se diluye empieza a tomar forma.',
    ],
    step: 'Tu siguiente paso: Define tu “Pilar Maestro”. Elige un solo dominio para estructurar esta semana y deja que el resto se apoyen en él.',
  },
  3: {
    title: 'Nivel 3: Funcional',
    color: '#c9a227',
    subtitle: '“Que lo bueno no sea enemigo de lo extraordinario”',
    paragraphs: [
      'Hay una forma de vivir en la que todo parece estar bien.',
      'Cumples, respondes, avanzas. Las cosas funcionan y, si alguien lo mira desde afuera, probablemente diría que vas bien. Y justamente ahí está lo interesante de este resultado.',
      'Cuando todo funciona, no hay urgencia de cambiar.',
      'Pero si te miras un poco más de cerca, empiezas a notar ciertos espacios que no estás atendiendo. Decisiones que vienes dejando para después, conversaciones que sabes que deberías tener, aspectos de tu vida que sostienes en automático porque ya aprendiste a hacerlo así.',
      'No incomoda lo suficiente como para obligarte a moverte, pero sí limita lo suficiente como para que no crezcas.',
      'Y sin darte cuenta, te acostumbras a una versión de tu vida que funciona… pero no necesariamente te representa por completo.',
    ],
    step: 'Tu siguiente paso: Auditoría de “Áreas Grises”. Vamos a identificar ese 20% de ajustes que liberará el 80% de tu potencial oculto.',
  },
  4: {
    title: 'Nivel 4: Desarrollo',
    color: '#16a34a',
    subtitle: '“Dueño de tu propio crecimiento”',
    paragraphs: [
      'Aquí ya hay algo distinto en la forma en la que te estás relacionando contigo mismo.',
      'No porque todo esté resuelto, sino porque hay más conciencia. Empiezas a ver con mayor claridad lo que te pasa, cómo respondes frente a eso y qué efecto tiene en lo que estás construyendo. Eso cambia la calidad de tus decisiones.',
      'Cuando una persona entra en este punto, deja de moverse solo por reacción y empieza a hacerlo con intención. Se equivoca, ajusta, vuelve a intentar… pero ya no desde el mismo lugar.',
      'Eso genera algo importante: sensación de dirección.',
      'El reto aquí no es llegar a un punto ideal. Es no soltar esa capacidad de observarte y ajustar, incluso cuando las cosas van bien.',
    ],
    step: 'Tu siguiente paso: Escalamiento. Es momento de sistematizar tus hábitos para que este bienestar sea automático y no dependa solo de tu fuerza de voluntad.',
  },
  5: {
    title: 'Nivel 5: Plenitud',
    color: '#2563eb',
    subtitle: '“La maestría de la coherencia”',
    paragraphs: [
      'A veces uno piensa que esto se trata de llegar a un punto en el que todo está resuelto.',
      'Pero cuando miras este resultado con calma, lo que aparece no es perfección, es coherencia.',
      'Hay una relación más clara entre lo que piensas, lo que haces y lo que estás construyendo. Las decisiones no salen solo desde la presión o la reacción, sino desde un lugar más consciente. Y eso se empieza a notar en todo: en cómo trabajas, en cómo te relacionas, en cómo eliges.',
      'Eso no elimina los retos, pero sí cambia la forma en que los enfrentas.',
      'Más que un resultado, esto habla de una forma de estar. De no perderte en medio de lo que pasa, de poder volver a ti incluso cuando las cosas se mueven.',
      'Y sostener eso, en el tiempo, también es parte del camino.',
    ],
    step: 'Tu siguiente paso: Trascendencia. ¿Cómo vas a usar esta claridad para potenciar a tu equipo o a tu entorno? Tu siguiente nivel es el liderazgo multiplicador.',
  },
};

export const WHAT_YOU_SEE_PARAGRAPHS = [
  'Es una fotografía de cómo has estado funcionando en los últimos meses. De las decisiones que has tomado, de lo que has sostenido… y también de lo que has evitado. Cuando uno mira esto con atención, empieza a notar algo importante: los resultados que tiene hoy no son un accidente, son la consecuencia de una forma de pensar, de actuar y, sobre todo, de observarse.',
  'Puede que haya partes de este resultado que te resulten cómodas… y otras que no tanto. Es normal. Nadie está completamente equilibrado, y el objetivo tampoco es estarlo. El valor de esto no está en el número, ni en la gráfica, está en lo que eres capaz de reconocer a partir de lo que estás viendo.',
  'Porque cuando logras ver con claridad, aparece una posibilidad distinta: dejar de reaccionar en automático y empezar a decidir con más conciencia. La pregunta no es si el resultado es bueno o malo, la verdadera pregunta es ¿qué estás dispuesto a hacer con esto?',
];

export const WHAT_TO_DO_PARAGRAPHS = [
  'Hasta aquí, lo que tienes es claridad. Que sirve, pero no es suficiente. Entender lo que te pasa no cambia nada por sí solo. Todos, en algún momento, hemos visto con claridad lo que deberíamos ajustar… y aun así seguimos haciendo lo mismo.',
  'Créeme que no es por falta de intención. Cambiar implica algo más incómodo: dejar de justificar lo que ya sabes que no te está funcionando. Si te detienes un momento en tu resultado, es probable que ya estés viendo por dónde empieza ese ajuste. No suele ser algo completamente nuevo, es eso que has venido postergando, esa decisión que sabes que tienes que tomar o ese comportamiento que has normalizado.',
  'El plan de acción no viene a darte respuestas mágicas. Viene a ponerte frente a algo más simple y retador: empezar a actuar distinto en aquello que ya lograste ver. No necesitas cambiar todo al mismo tiempo, solo debes dejar de mirar hacia otro lado en lo que hoy ya es evidente. Al final, no se trata de tener un buen diagnóstico. Aquí vinimos a elegir a qué quieres darle prioridad, y eso solo depende de ti.',
];

export const ACTION_STEPS = [
  {
    num: 1,
    title: 'Documenta tu estado actual',
    text: 'No lo dejes en una impresión general, baja lo que viste a algo concreto. Mira tus resultados y nombra qué está pasando en cada dominio. Dónde estás bien, dónde no y qué se repite. Escríbelo sin adornarlo y sin suavizarlo.',
    insight: 'Cuando lo pones en claro, deja de ser una sensación… y se convierte en algo con lo que puedes trabajar.',
  },
  {
    num: 2,
    title: 'Identifica tu fuga de energía',
    text: 'No intentes abarcar todo. Elige un solo punto en el que quieras y necesites trabajar. Ese que más se repite, que más te desgasta o que vienes evitando. No tiene que ser el más grave, pero sí el que hoy más impacto está teniendo en tu vida.',
    insight: 'Mientras eso siga ahí, todo lo demás se vuelve más difícil de sostener.',
  },
  {
    num: 3,
    title: 'Define el objetivo mínimo (7 días)',
    text: 'Aterriza ese punto en una acción concreta. Algo específico, medible y que realmente puedas cumplir durante los próximos siete días. No busques hacerlo perfecto, busca poder repetirlo consistentemente.',
    insight: 'Si no puedes sostenerlo en un mal día, es demasiado grande.',
  },
  {
    num: 4,
    title: 'Ajusta tu entorno',
    text: 'Mira qué está jugando a favor y qué está jugando en contra. Organiza tu espacio, tu tiempo o tus herramientas para que la acción que definiste sea más fácil de ejecutar. Quita fricciones innecesarias y evita depender solo de la fuerza de voluntad.',
    insight: 'Cuando el entorno acompaña, sostener el cambio deja de ser una lucha constante.',
  },
  {
    num: 5,
    title: 'Hazlo visible para alguien más',
    text: 'Elige a una persona y cuéntale lo que te propusiste. No para que te controle, sino para que exista fuera de tu cabeza. Cuando lo pones en palabras, cambia la forma en la que te comprometes.',
    insight: 'Asegúrate de que sea alguien que no te deje soltarlo tan fácil.',
  },
  {
    num: 6,
    title: 'Mide lo que haces cada día',
    text: 'Al final del día, revisa si cumpliste, nada de explicaciones largas, solo escribe si cumplí o no cumplí. Si quieres, califica cómo estuvo tu energía y tu enfoque ese día.',
    insight: 'No se trata de hacerlo perfecto. La tarea es no perderte en el proceso.',
  },
  {
    num: 7,
    title: 'Revisa tu semana',
    text: 'Antes de empezar una nueva semana, detente unos minutos. Mira qué funcionó, qué no y qué necesitas ajustar. No cambies todo, ajusta lo necesario para sostener lo que ya empezaste.',
    insight: 'El avance no viene de hacerlo distinto cada vez, sino de mejorar sobre lo que ya estás haciendo.',
  },
  {
    num: 8,
    title: 'Vuelve a medirte',
    text: 'En unas semanas, revisa el diagnóstico y establece si hay mejoría. Ahí es donde empiezas a notar si lo que estás haciendo realmente está moviendo algo o no.',
    insight: 'El cambio no siempre se siente en el día a día… pero sí se hace evidente cuando lo comparas.',
  },
];

export const CLOSING_QUOTE =
  'No se trata de saber más, sino de actuar mejor. Pequeñas decisiones, bien sostenidas, terminan cambiando el rumbo de tu vida.';
