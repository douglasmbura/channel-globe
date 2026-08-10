/**
 * Multilingual long-form copy engine.
 *
 * Every localized route (`/es/watch/nigeria`, `/ru/watch/nigeria/genre/news`,
 * `/hi/watch/nigeria/channel-x`, ...) used to render the SAME English body
 * text as its `/en` counterpart. Google treated those as duplicates and
 * picked its own canonical, which is why tens of thousands of pages sat in
 * "Duplicate, Google chose different canonical".
 *
 * This module gives each language its own sentence banks, so a localized page
 * is written in that language AND differs from every other page of the same
 * type (variant selection is seeded by a stable hash of the page slug + lang).
 * It is a pure function — SSR output and hydrated output always match.
 */

export type CopyLang =
  | 'en' | 'es' | 'fr' | 'de' | 'pt' | 'ar' | 'zh' | 'hi' | 'sw' | 'id' | 'ru';

export interface CopyVars {
  /** Page subject, e.g. "Nigeria", "NTA News", "News channels from Nigeria" */
  s: string;
  /** Country name */
  c: string;
  /** Topic / genre / category, lowercase */
  t: string;
  /** Channel count when known */
  n?: number;
}

interface Pack {
  intro: string[];
  offering: string[];
  access: string[];
  platform: string[];
  audience: string[];
  closer: string[];
  headings: { about: string; watch: string; who: string };
  titles: { country: string; genre: string; countryGenre: string; channel: string };
  descs: { country: string; genre: string; countryGenre: string; channel: string };
}

const PACKS: Record<CopyLang, Pack> = {
  en: {
    intro: [
      '{s} brings together the free-to-air {t} television you can watch right now from {c}, streamed straight to your browser.',
      'This page collects the live {t} streams tied to {c} so you can start watching {s} in a single click.',
      'Everything listed under {s} is a live {t} feed originating in {c}, playable without an account or a download.',
    ],
    offering: [
      'The line-up mixes flagship national broadcasters with smaller regional stations, so the schedule swings between live coverage, studio talk, and locally produced formats.',
      'Programming runs the full day: morning bulletins, afternoon magazines, prime-time productions and overnight repeats, exactly as they air at home.',
      'You will find both the big networks everyone in {c} knows and niche channels that rarely leave their home market.',
    ],
    access: [
      'Streams play in the browser on desktop, phone and smart TV — no app, no subscription, no regional blackout.',
      'Because these feeds are distributed free-to-air over the open web, they work anywhere you have a connection.',
      'Nothing here is behind a paywall: press play and the signal starts, wherever in the world you happen to be.',
    ],
    platform: [
      'CartoTV indexes more than 10,000 of these channels from 179 countries and keeps them searchable from one place.',
      'On CartoTV the same page also links you sideways — to other genres from {c} and to comparable channels elsewhere.',
      'CartoTV adds a favourites shortcut, an instant search box and a 3D globe you can spin to jump between countries.',
    ],
    audience: [
      'It is a common stop for people from {c} living abroad, language learners, journalists and anyone comparing how {t} is covered outside the usual global outlets.',
      'Diaspora viewers, travellers and researchers use pages like this to stay close to {c} without a cable contract.',
      'If you follow {c} for work, family or study, this is the fastest route to its live {t} output.',
    ],
    closer: [
      'Bookmark the page to come back, or use the links below to keep exploring {c}.',
      'Save what you like to favourites and browse on — the rest of the {c} catalogue is one click away.',
      'When you are done here, the related links lead to more {t} channels and other countries.',
    ],
    headings: { about: 'About {s}', watch: 'Watching {s} online', who: 'Who watches {s}' },
    titles: {
      country: 'Watch {c} TV Live Free Online | CartoTV',
      genre: 'Free Live {s} TV Channels Online | CartoTV',
      countryGenre: 'Free {s} TV Channels from {c} Live | CartoTV',
      channel: '{s} Live – {c} | CartoTV',
    },
    descs: {
      country: 'Watch free live TV from {c}. News, sports, entertainment and more, streaming instantly in your browser — no signup.',
      genre: 'Stream free live {t} channels from around the world. Instant playback, no account, no subscription.',
      countryGenre: 'Watch free live {t} channels from {c}. Every {t} broadcaster in one place, streaming instantly.',
      channel: 'Watch {s} live free from {c}. Stream {t} online instantly — no sign-up required.',
    },
  },

  es: {
    intro: [
      '{s} reúne la televisión {t} en abierto que puedes ver ahora mismo desde {c}, directamente en tu navegador.',
      'Esta página agrupa las emisiones {t} en directo vinculadas a {c} para que empieces a ver {s} con un solo clic.',
      'Todo lo que aparece bajo {s} es una señal {t} en vivo procedente de {c}, sin cuenta ni descargas.',
    ],
    offering: [
      'La programación combina las grandes cadenas nacionales con emisoras regionales más pequeñas: informativos en directo, tertulias de estudio y formatos de producción local.',
      'La parrilla cubre el día entero: boletines matinales, magacines de tarde, producciones de máxima audiencia y reposiciones nocturnas, tal como se emiten allí.',
      'Encontrarás tanto las cadenas que todo el mundo conoce en {c} como canales de nicho que rara vez salen de su mercado.',
    ],
    access: [
      'Las señales se reproducen en el navegador desde ordenador, móvil o smart TV: sin aplicación, sin suscripción y sin bloqueos regionales.',
      'Al tratarse de emisiones en abierto distribuidas por internet, funcionan desde cualquier lugar con conexión.',
      'Nada está detrás de un muro de pago: pulsa reproducir y la señal arranca, estés donde estés.',
    ],
    platform: [
      'CartoTV indexa más de 10.000 canales de 179 países y los mantiene buscables desde un mismo sitio.',
      'En CartoTV esta misma página enlaza también con otros géneros de {c} y con canales equivalentes de otros países.',
      'CartoTV añade favoritos, buscador instantáneo y un globo terráqueo 3D que puedes girar para saltar de país en país.',
    ],
    audience: [
      'Es una parada habitual para personas de {c} que viven fuera, estudiantes de idiomas, periodistas y cualquiera que quiera ver cómo se cubre {t} lejos de los medios globales de siempre.',
      'La diáspora, los viajeros y los investigadores usan páginas como esta para seguir a {c} sin contratar cable.',
      'Si sigues {c} por trabajo, familia o estudios, esta es la vía más rápida a su {t} en directo.',
    ],
    closer: [
      'Guarda la página en marcadores o usa los enlaces de abajo para seguir explorando {c}.',
      'Añade a favoritos lo que te guste y sigue navegando: el resto del catálogo de {c} está a un clic.',
      'Cuando termines, los enlaces relacionados llevan a más canales de {t} y a otros países.',
    ],
    headings: { about: 'Sobre {s}', watch: 'Ver {s} en línea', who: 'Quién ve {s}' },
    titles: {
      country: 'Ver TV de {c} en directo y gratis | CartoTV',
      genre: 'Canales de {s} en directo y gratis | CartoTV',
      countryGenre: 'Canales de {s} de {c} en directo y gratis | CartoTV',
      channel: '{s} en directo – {c} | CartoTV',
    },
    descs: {
      country: 'Ve televisión de {c} gratis y en directo: noticias, deportes y entretenimiento en tu navegador, sin registro.',
      genre: 'Canales de {t} en directo y gratis de todo el mundo. Reproducción inmediata, sin cuenta ni suscripción.',
      countryGenre: 'Canales de {t} de {c} en directo y gratis. Todas las emisoras de {t} reunidas en un solo lugar.',
      channel: 'Ve {s} en directo y gratis desde {c}. Emisión de {t} al instante, sin registro.',
    },
  },

  fr: {
    intro: [
      '{s} rassemble la télévision {t} en clair que vous pouvez regarder depuis {c}, directement dans votre navigateur.',
      'Cette page réunit les flux {t} en direct liés à {c} pour lancer {s} en un seul clic.',
      'Tout ce qui figure sous {s} est un direct {t} venu de {c}, sans compte ni téléchargement.',
    ],
    offering: [
      'La grille mêle les grandes chaînes nationales et des stations régionales plus modestes : directs, plateaux de débat et productions locales.',
      'La journée est couverte de bout en bout : journaux du matin, magazines de l\'après-midi, prime time et rediffusions nocturnes, telles qu\'elles sont diffusées sur place.',
      'On y trouve aussi bien les réseaux que tout le monde connaît en {c} que des chaînes de niche rarement visibles ailleurs.',
    ],
    access: [
      'Les flux se lisent dans le navigateur sur ordinateur, mobile et TV connectée : pas d\'application, pas d\'abonnement, pas de blocage géographique.',
      'Ces signaux étant diffusés en clair sur le web ouvert, ils fonctionnent partout où vous avez une connexion.',
      'Rien n\'est payant : appuyez sur lecture et le direct démarre, où que vous soyez.',
    ],
    platform: [
      'CartoTV référence plus de 10 000 chaînes issues de 179 pays et les rend consultables au même endroit.',
      'Sur CartoTV, cette page renvoie aussi vers les autres genres de {c} et vers des chaînes comparables ailleurs.',
      'CartoTV ajoute les favoris, une recherche instantanée et un globe 3D à faire tourner pour changer de pays.',
    ],
    audience: [
      'C\'est un passage fréquent pour les personnes de {c} installées à l\'étranger, les apprenants, les journalistes et tous ceux qui veulent voir comment {t} est traité hors des grands médias mondiaux.',
      'Diaspora, voyageurs et chercheurs utilisent ce type de page pour rester proches de {c} sans abonnement câble.',
      'Si vous suivez {c} pour le travail, la famille ou les études, c\'est le chemin le plus direct vers son {t} en direct.',
    ],
    closer: [
      'Ajoutez la page à vos favoris ou suivez les liens ci-dessous pour continuer à explorer {c}.',
      'Enregistrez ce qui vous plaît : le reste du catalogue de {c} est à un clic.',
      'Une fois terminé, les liens associés mènent à d\'autres chaînes {t} et à d\'autres pays.',
    ],
    headings: { about: 'À propos de {s}', watch: 'Regarder {s} en ligne', who: 'Qui regarde {s}' },
    titles: {
      country: 'Regarder la TV de {c} en direct et gratuitement | CartoTV',
      genre: 'Chaînes {s} en direct et gratuites | CartoTV',
      countryGenre: 'Chaînes {s} de {c} en direct et gratuites | CartoTV',
      channel: '{s} en direct – {c} | CartoTV',
    },
    descs: {
      country: 'Regardez la télévision de {c} gratuitement et en direct : info, sport et divertissement dans votre navigateur, sans inscription.',
      genre: 'Chaînes {t} en direct et gratuites du monde entier. Lecture immédiate, sans compte ni abonnement.',
      countryGenre: 'Chaînes {t} de {c} en direct et gratuites, réunies au même endroit et lisibles immédiatement.',
      channel: 'Regardez {s} en direct et gratuitement depuis {c}. Flux {t} instantané, sans inscription.',
    },
  },

  de: {
    intro: [
      '{s} bündelt das frei empfangbare {t}-Fernsehen aus {c}, das Sie sofort im Browser ansehen können.',
      'Diese Seite sammelt die {t}-Livestreams rund um {c}, damit Sie {s} mit einem Klick starten können.',
      'Alles unter {s} ist ein {t}-Livesignal aus {c} — ohne Konto, ohne Download.',
    ],
    offering: [
      'Das Angebot mischt große nationale Sender mit kleineren regionalen Stationen: Livestrecken, Studiogespräche und lokal produzierte Formate.',
      'Der Sendetag ist komplett abgedeckt: Frühnachrichten, Nachmittagsmagazine, Primetime und Nachtwiederholungen, genau wie vor Ort ausgestrahlt.',
      'Sie finden sowohl die Netzwerke, die in {c} jeder kennt, als auch Nischenkanäle, die ihren Heimatmarkt kaum verlassen.',
    ],
    access: [
      'Die Streams laufen im Browser auf Desktop, Smartphone und Smart-TV — keine App, kein Abo, keine regionale Sperre.',
      'Da diese Signale frei über das offene Web verbreitet werden, funktionieren sie überall mit Internetverbindung.',
      'Nichts steckt hinter einer Bezahlschranke: Play drücken, und das Signal startet.',
    ],
    platform: [
      'CartoTV erfasst über 10.000 solcher Kanäle aus 179 Ländern und hält sie an einem Ort durchsuchbar.',
      'Auf CartoTV verlinkt dieselbe Seite auch weiter — zu anderen Genres aus {c} und zu vergleichbaren Sendern anderswo.',
      'CartoTV ergänzt Favoriten, eine Sofortsuche und einen 3D-Globus, den Sie drehen können, um Länder zu wechseln.',
    ],
    audience: [
      'Ein häufiger Anlaufpunkt für Menschen aus {c} im Ausland, Sprachlernende, Journalistinnen und alle, die sehen wollen, wie {t} jenseits der globalen Großmedien berichtet wird.',
      'Diaspora, Reisende und Forschende nutzen solche Seiten, um ohne Kabelvertrag nah an {c} zu bleiben.',
      'Wer {c} beruflich, familiär oder im Studium verfolgt, kommt hier am schnellsten an dessen {t}-Programm.',
    ],
    closer: [
      'Setzen Sie ein Lesezeichen oder folgen Sie den Links unten, um {c} weiter zu erkunden.',
      'Speichern Sie Favoriten und stöbern Sie weiter — der Rest des {c}-Katalogs ist einen Klick entfernt.',
      'Zum Schluss führen die verwandten Links zu weiteren {t}-Sendern und anderen Ländern.',
    ],
    headings: { about: 'Über {s}', watch: '{s} online ansehen', who: 'Wer {s} schaut' },
    titles: {
      country: '{c} TV live und kostenlos ansehen | CartoTV',
      genre: 'Kostenlose {s}-Sender im Livestream | CartoTV',
      countryGenre: 'Kostenlose {s}-Sender aus {c} live | CartoTV',
      channel: '{s} live – {c} | CartoTV',
    },
    descs: {
      country: 'Fernsehen aus {c} kostenlos live streamen: Nachrichten, Sport und Unterhaltung direkt im Browser, ohne Anmeldung.',
      genre: 'Kostenlose {t}-Sender aus aller Welt im Livestream. Sofort abspielbar, ohne Konto und ohne Abo.',
      countryGenre: 'Kostenlose {t}-Sender aus {c} im Livestream — alle Anbieter an einem Ort, sofort abspielbar.',
      channel: '{s} live und kostenlos aus {c} streamen. {t} sofort im Browser, ohne Anmeldung.',
    },
  },

  pt: {
    intro: [
      '{s} reúne a televisão {t} aberta que você pode assistir agora a partir de {c}, direto no navegador.',
      'Esta página junta as transmissões {t} ao vivo ligadas a {c} para você começar a ver {s} num clique.',
      'Tudo listado em {s} é um sinal {t} ao vivo vindo de {c}, sem conta e sem download.',
    ],
    offering: [
      'A grade mistura as grandes emissoras nacionais com estações regionais menores: coberturas ao vivo, mesas de debate e produções locais.',
      'O dia inteiro está coberto: telejornais da manhã, revistas da tarde, horário nobre e reprises da madrugada, exatamente como vão ao ar por lá.',
      'Há tanto as redes que todo mundo conhece em {c} quanto canais de nicho que raramente saem do mercado local.',
    ],
    access: [
      'Os sinais tocam no navegador em computador, celular e smart TV — sem app, sem assinatura e sem bloqueio regional.',
      'Como são transmissões abertas distribuídas pela web, funcionam de qualquer lugar com conexão.',
      'Nada fica atrás de paywall: aperte play e o sinal começa, esteja onde estiver.',
    ],
    platform: [
      'A CartoTV indexa mais de 10.000 canais de 179 países e mantém tudo pesquisável em um só lugar.',
      'Na CartoTV esta mesma página leva também a outros gêneros de {c} e a canais equivalentes de outros países.',
      'A CartoTV acrescenta favoritos, busca instantânea e um globo 3D que você gira para trocar de país.',
    ],
    audience: [
      'É parada comum para pessoas de {c} que moram fora, estudantes de idiomas, jornalistas e quem quer ver como {t} é tratado longe dos grandes veículos globais.',
      'Diáspora, viajantes e pesquisadores usam páginas assim para acompanhar {c} sem contratar TV a cabo.',
      'Se você acompanha {c} por trabalho, família ou estudo, este é o caminho mais rápido para o {t} ao vivo de lá.',
    ],
    closer: [
      'Salve a página nos favoritos ou use os links abaixo para continuar explorando {c}.',
      'Guarde o que gostar e siga navegando: o resto do catálogo de {c} está a um clique.',
      'Ao terminar, os links relacionados levam a mais canais de {t} e a outros países.',
    ],
    headings: { about: 'Sobre {s}', watch: 'Assistir {s} online', who: 'Quem assiste {s}' },
    titles: {
      country: 'Assistir TV de {c} ao vivo e grátis | CartoTV',
      genre: 'Canais de {s} ao vivo e grátis | CartoTV',
      countryGenre: 'Canais de {s} de {c} ao vivo e grátis | CartoTV',
      channel: '{s} ao vivo – {c} | CartoTV',
    },
    descs: {
      country: 'Assista TV de {c} grátis e ao vivo: notícias, esportes e entretenimento no navegador, sem cadastro.',
      genre: 'Canais de {t} ao vivo e grátis do mundo todo. Reprodução imediata, sem conta e sem assinatura.',
      countryGenre: 'Canais de {t} de {c} ao vivo e grátis, reunidos num só lugar e prontos para assistir.',
      channel: 'Assista {s} ao vivo e grátis de {c}. Transmissão de {t} na hora, sem cadastro.',
    },
  },

  ar: {
    intro: [
      '{s} يجمع قنوات {t} المفتوحة التي يمكنك مشاهدتها الآن من {c} مباشرة داخل المتصفح.',
      'تجمع هذه الصفحة بثوث {t} المباشرة المرتبطة بـ{c} لتبدأ مشاهدة {s} بنقرة واحدة.',
      'كل ما يظهر ضمن {s} هو بث {t} حي قادم من {c}، بلا حساب وبلا تحميل.',
    ],
    offering: [
      'تمزج الشبكة بين القنوات الوطنية الكبرى ومحطات محلية أصغر: تغطيات مباشرة، برامج حوارية، وإنتاجات محلية.',
      'يمتد البث طوال اليوم: نشرات الصباح، مجلات ما بعد الظهر، برامج الذروة، وإعادات الليل، تمامًا كما تُبث هناك.',
      'ستجد الشبكات التي يعرفها الجميع في {c} إلى جانب قنوات متخصصة نادرًا ما تُشاهد خارج سوقها.',
    ],
    access: [
      'يعمل البث داخل المتصفح على الحاسوب والهاتف والتلفاز الذكي: بلا تطبيق وبلا اشتراك وبلا حجب جغرافي.',
      'لأن هذه إشارات مفتوحة تُوزَّع عبر الإنترنت، فهي تعمل من أي مكان فيه اتصال.',
      'لا شيء خلف جدار دفع: اضغط تشغيل ويبدأ البث أينما كنت.',
    ],
    platform: [
      'تفهرس CartoTV أكثر من 10,000 قناة من 179 دولة وتبقيها قابلة للبحث في مكان واحد.',
      'في CartoTV تقودك الصفحة نفسها أيضًا إلى أنواع أخرى من {c} وإلى قنوات مشابهة في بلدان أخرى.',
      'تضيف CartoTV المفضلة والبحث الفوري وكرة أرضية ثلاثية الأبعاد يمكنك تدويرها للتنقل بين الدول.',
    ],
    audience: [
      'محطة معتادة لأبناء {c} في المهجر، ولمتعلمي اللغة، وللصحفيين، ولكل من يريد رؤية كيف يُغطى {t} بعيدًا عن كبرى الشبكات العالمية.',
      'يستخدم المغتربون والمسافرون والباحثون صفحات كهذه لمتابعة {c} دون اشتراك كابل.',
      'إن كنت تتابع {c} للعمل أو العائلة أو الدراسة، فهذا أسرع طريق إلى {t} المباشر منها.',
    ],
    closer: [
      'احفظ الصفحة أو استخدم الروابط أدناه لمواصلة استكشاف {c}.',
      'أضف ما يعجبك إلى المفضلة وتابع التصفح: بقية قنوات {c} على بعد نقرة.',
      'عند الانتهاء، تقودك الروابط ذات الصلة إلى مزيد من قنوات {t} وإلى دول أخرى.',
    ],
    headings: { about: 'عن {s}', watch: 'مشاهدة {s} عبر الإنترنت', who: 'من يشاهد {s}' },
    titles: {
      country: 'مشاهدة قنوات {c} بث مباشر مجاني | CartoTV',
      genre: 'قنوات {s} بث مباشر مجاني | CartoTV',
      countryGenre: 'قنوات {s} من {c} بث مباشر مجاني | CartoTV',
      channel: '{s} بث مباشر – {c} | CartoTV',
    },
    descs: {
      country: 'شاهد تلفزيون {c} مباشرة ومجانًا: أخبار ورياضة وترفيه داخل المتصفح، بدون تسجيل.',
      genre: 'قنوات {t} مباشرة ومجانية من كل العالم. تشغيل فوري بلا حساب وبلا اشتراك.',
      countryGenre: 'قنوات {t} من {c} مباشرة ومجانًا، مجمّعة في مكان واحد وجاهزة للتشغيل.',
      channel: 'شاهد {s} مباشرة ومجانًا من {c}. بث {t} فوري بدون تسجيل.',
    },
  },

  zh: {
    intro: [
      '{s} 汇集了来自{c}、现在就能在浏览器里直接观看的免费{t}电视信号。',
      '本页整理了与{c}相关的{t}直播源，一次点击即可开始观看{s}。',
      '{s} 下列出的每一条都是来自{c}的{t}实时信号，无需注册、无需下载。',
    ],
    offering: [
      '片单既有全国性的大台，也有规模较小的地方台：现场报道、演播室访谈和本地自制节目交替出现。',
      '编排覆盖全天：早间新闻、午后杂志节目、黄金档和深夜重播，与当地播出的顺序一致。',
      '你既能看到{c}人人熟悉的主流频道，也能看到很少走出本土市场的小众频道。',
    ],
    access: [
      '信号可在电脑、手机和智能电视的浏览器中直接播放——无需应用、无需订阅、没有地区封锁。',
      '这些都是通过开放网络分发的免费信号，只要有网络连接，在哪里都能收看。',
      '没有任何付费墙：按下播放，画面即刻开始。',
    ],
    platform: [
      'CartoTV 收录了来自 179 个国家的一万多个此类频道，并让它们在同一个地方可被搜索。',
      '在 CartoTV，这个页面还会横向连接到{c}的其他类型频道，以及其他国家的同类频道。',
      'CartoTV 还提供收藏、即时搜索，以及可以旋转切换国家的 3D 地球。',
    ],
    audience: [
      '旅居海外的{c}人、语言学习者、记者，以及想了解主流全球媒体之外如何报道{t}的人，都会来到这里。',
      '海外华人社群、旅行者和研究者用这样的页面保持与{c}的联系，而不必签有线电视合约。',
      '如果你因工作、家庭或学业而关注{c}，这里是获取其{t}直播最快的入口。',
    ],
    closer: [
      '把页面加入书签，或通过下方链接继续探索{c}。',
      '把喜欢的频道加入收藏，{c}的其余频道也只差一次点击。',
      '看完之后，相关链接会带你去更多{t}频道和其他国家。',
    ],
    headings: { about: '关于 {s}', watch: '在线观看 {s}', who: '谁在看 {s}' },
    titles: {
      country: '免费在线观看{c}电视直播 | CartoTV',
      genre: '免费{s}频道在线直播 | CartoTV',
      countryGenre: '{c}的免费{s}频道直播 | CartoTV',
      channel: '{s} 直播 – {c} | CartoTV',
    },
    descs: {
      country: '免费观看{c}电视直播：新闻、体育与娱乐频道，浏览器内即时播放，无需注册。',
      genre: '免费观看全球{t}频道直播，即点即看，无需账号与订阅。',
      countryGenre: '免费观看{c}的{t}频道直播，全部集中在一处，即点即看。',
      channel: '免费观看来自{c}的 {s} 直播，{t}节目即时播放，无需注册。',
    },
  },

  hi: {
    intro: [
      '{s} में {c} से आने वाले वे मुफ़्त {t} चैनल शामिल हैं जिन्हें आप अभी ब्राउज़र में देख सकते हैं।',
      'यह पेज {c} से जुड़ी {t} लाइव स्ट्रीम एक जगह लाता है, ताकि आप एक क्लिक में {s} देखना शुरू कर सकें।',
      '{s} के नीचे दी गई हर स्ट्रीम {c} से आ रही लाइव {t} फ़ीड है — बिना खाते और बिना डाउनलोड के।',
    ],
    offering: [
      'सूची में बड़े राष्ट्रीय प्रसारक भी हैं और छोटे क्षेत्रीय स्टेशन भी: लाइव कवरेज, स्टूडियो चर्चा और स्थानीय रूप से बने कार्यक्रम।',
      'पूरा दिन कवर होता है — सुबह के बुलेटिन, दोपहर के कार्यक्रम, प्राइम टाइम और रात के दोहराव, ठीक वैसे ही जैसे वहाँ प्रसारित होते हैं।',
      'यहाँ {c} के जाने-पहचाने नेटवर्क भी मिलेंगे और वे चैनल भी जो अपने बाज़ार से बाहर कम ही दिखते हैं।',
    ],
    access: [
      'स्ट्रीम कंप्यूटर, मोबाइल और स्मार्ट टीवी के ब्राउज़र में चलती हैं — न ऐप, न सब्सक्रिप्शन, न क्षेत्रीय रोक।',
      'ये सिग्नल खुले इंटरनेट पर मुफ़्त वितरित होते हैं, इसलिए कनेक्शन हो तो कहीं से भी चलते हैं।',
      'कुछ भी पेवॉल के पीछे नहीं है: प्ले दबाइए और प्रसारण शुरू।',
    ],
    platform: [
      'CartoTV 179 देशों के 10,000 से अधिक ऐसे चैनल सूचीबद्ध करता है और सबको एक जगह खोजने योग्य रखता है।',
      'CartoTV पर यही पेज {c} की दूसरी श्रेणियों और अन्य देशों के समान चैनलों से भी जोड़ता है।',
      'CartoTV में पसंदीदा सूची, तुरंत खोज और एक 3D ग्लोब भी है जिसे घुमाकर देश बदले जा सकते हैं।',
    ],
    audience: [
      'विदेश में रह रहे {c} के लोग, भाषा सीखने वाले, पत्रकार और वे सभी यहाँ आते हैं जो देखना चाहते हैं कि बड़े वैश्विक चैनलों से अलग {t} कैसे दिखाया जाता है।',
      'प्रवासी दर्शक, यात्री और शोधकर्ता ऐसे पेजों से बिना केबल कनेक्शन के {c} से जुड़े रहते हैं।',
      'अगर आप काम, परिवार या पढ़ाई की वजह से {c} पर नज़र रखते हैं, तो वहाँ का लाइव {t} पाने का यह सबसे तेज़ रास्ता है।',
    ],
    closer: [
      'पेज को बुकमार्क करें या नीचे दिए लिंक से {c} को और देखें।',
      'जो पसंद आए उसे पसंदीदा में जोड़ें — {c} का बाकी संग्रह एक क्लिक दूर है।',
      'देख चुकने पर संबंधित लिंक आपको और {t} चैनलों तथा दूसरे देशों तक ले जाएँगे।',
    ],
    headings: { about: '{s} के बारे में', watch: '{s} ऑनलाइन देखें', who: '{s} कौन देखता है' },
    titles: {
      country: '{c} का लाइव टीवी मुफ़्त देखें | CartoTV',
      genre: 'मुफ़्त {s} चैनल लाइव देखें | CartoTV',
      countryGenre: '{c} के मुफ़्त {s} चैनल लाइव | CartoTV',
      channel: '{s} लाइव – {c} | CartoTV',
    },
    descs: {
      country: '{c} का टीवी मुफ़्त और लाइव देखें: समाचार, खेल और मनोरंजन, ब्राउज़र में तुरंत, बिना रजिस्ट्रेशन।',
      genre: 'दुनिया भर के {t} चैनल मुफ़्त और लाइव। तुरंत चलाएँ, न खाता चाहिए न सब्सक्रिप्शन।',
      countryGenre: '{c} के {t} चैनल मुफ़्त और लाइव, सब एक ही जगह और तुरंत चलने को तैयार।',
      channel: '{c} से {s} लाइव और मुफ़्त देखें। {t} स्ट्रीम तुरंत, बिना रजिस्ट्रेशन।',
    },
  },

  sw: {
    intro: [
      '{s} inakusanya vituo huria vya {t} unavyoweza kutazama sasa hivi kutoka {c}, moja kwa moja kwenye kivinjari.',
      'Ukurasa huu unakusanya matangazo ya moja kwa moja ya {t} yanayohusiana na {c} ili uanze kutazama {s} kwa mbofyo mmoja.',
      'Kila kitu kilichoorodheshwa chini ya {s} ni matangazo hai ya {t} kutoka {c} — bila akaunti wala kupakua.',
    ],
    offering: [
      'Orodha inachanganya vituo vikubwa vya kitaifa na vituo vidogo vya mikoa: matangazo ya moja kwa moja, mijadala ya studio na vipindi vinavyotengenezwa nchini.',
      'Ratiba inashughulikia siku nzima: taarifa za asubuhi, vipindi vya mchana, saa za kilele na marudio ya usiku, kama vinavyorushwa huko.',
      'Utapata mitandao inayojulikana kwa kila mtu {c} na pia vituo maalum ambavyo mara chache huonekana nje ya soko lao.',
    ],
    access: [
      'Matangazo yanacheza kwenye kivinjari cha kompyuta, simu na runinga janja — bila programu, bila usajili na bila vizuizi vya eneo.',
      'Kwa kuwa hivi ni vituo huria vinavyosambazwa kwenye mtandao wazi, hufanya kazi popote penye muunganisho.',
      'Hakuna kitu nyuma ya malipo: bonyeza cheza na matangazo yanaanza.',
    ],
    platform: [
      'CartoTV inaorodhesha zaidi ya vituo 10,000 kutoka nchi 179 na kuviweka vitafutike mahali pamoja.',
      'Kwenye CartoTV ukurasa huu pia unakuunganisha na aina nyingine za vipindi kutoka {c} na vituo vinavyofanana kwingineko.',
      'CartoTV inaongeza vipendwa, utafutaji wa haraka na dunia ya 3D unayoweza kuizungusha kubadili nchi.',
    ],
    audience: [
      'Ni mahali wanapopita mara nyingi watu wa {c} walioko ughaibuni, wanafunzi wa lugha, waandishi wa habari na yeyote anayetaka kuona jinsi {t} inavyoripotiwa nje ya vyombo vikubwa vya kimataifa.',
      'Wahamiaji, wasafiri na watafiti hutumia kurasa kama hii kuendelea kuwa karibu na {c} bila mkataba wa kebo.',
      'Ikiwa unafuatilia {c} kwa kazi, familia au masomo, hii ndiyo njia ya haraka zaidi kufikia {t} yake ya moja kwa moja.',
    ],
    closer: [
      'Hifadhi ukurasa au tumia viungo vilivyo hapa chini kuendelea kuchunguza {c}.',
      'Weka unavyopenda kwenye vipendwa — vituo vingine vya {c} viko mbofyo mmoja tu.',
      'Ukimaliza, viungo vinavyohusiana vitakupeleka kwenye vituo zaidi vya {t} na nchi nyingine.',
    ],
    headings: { about: 'Kuhusu {s}', watch: 'Kutazama {s} mtandaoni', who: 'Nani hutazama {s}' },
    titles: {
      country: 'Tazama TV ya {c} moja kwa moja bure | CartoTV',
      genre: 'Vituo vya {s} moja kwa moja bila malipo | CartoTV',
      countryGenre: 'Vituo vya {s} kutoka {c} moja kwa moja bure | CartoTV',
      channel: '{s} moja kwa moja – {c} | CartoTV',
    },
    descs: {
      country: 'Tazama televisheni ya {c} bure na moja kwa moja: habari, michezo na burudani kwenye kivinjari, bila usajili.',
      genre: 'Vituo vya {t} vya moja kwa moja bila malipo kutoka duniani kote. Vinacheza papo hapo, bila akaunti.',
      countryGenre: 'Vituo vya {t} kutoka {c} moja kwa moja na bure, vyote mahali pamoja na tayari kucheza.',
      channel: 'Tazama {s} moja kwa moja bure kutoka {c}. Matangazo ya {t} papo hapo, bila usajili.',
    },
  },

  id: {
    intro: [
      '{s} mengumpulkan siaran {t} gratis dari {c} yang bisa Anda tonton sekarang langsung di peramban.',
      'Halaman ini menghimpun siaran langsung {t} yang terkait dengan {c} agar Anda bisa mulai menonton {s} dalam satu klik.',
      'Semua yang tercantum di {s} adalah sinyal {t} langsung dari {c} — tanpa akun, tanpa unduhan.',
    ],
    offering: [
      'Daftarnya memadukan stasiun nasional besar dengan stasiun daerah yang lebih kecil: liputan langsung, bincang studio, dan program produksi lokal.',
      'Jadwalnya menutupi sepanjang hari: buletin pagi, majalah sore, prime time, dan tayangan ulang malam, persis seperti disiarkan di sana.',
      'Ada jaringan yang dikenal semua orang di {c} sekaligus kanal khusus yang jarang terlihat di luar pasarnya.',
    ],
    access: [
      'Siaran diputar di peramban pada komputer, ponsel, dan smart TV — tanpa aplikasi, tanpa langganan, tanpa blokir wilayah.',
      'Karena sinyal ini disiarkan bebas melalui web terbuka, semuanya bisa diakses dari mana saja selama ada koneksi.',
      'Tidak ada yang berbayar: tekan putar dan siaran langsung dimulai.',
    ],
    platform: [
      'CartoTV mengindeks lebih dari 10.000 kanal semacam ini dari 179 negara dan membuatnya dapat dicari di satu tempat.',
      'Di CartoTV halaman yang sama juga mengarahkan Anda ke genre lain dari {c} dan ke kanal serupa di negara lain.',
      'CartoTV menambahkan favorit, pencarian instan, dan globe 3D yang bisa diputar untuk berpindah negara.',
    ],
    audience: [
      'Halaman ini sering dikunjungi warga {c} di luar negeri, pelajar bahasa, jurnalis, dan siapa pun yang ingin melihat bagaimana {t} disajikan di luar media global arus utama.',
      'Diaspora, pelancong, dan peneliti memakai halaman seperti ini untuk tetap dekat dengan {c} tanpa berlangganan kabel.',
      'Jika Anda mengikuti {c} untuk pekerjaan, keluarga, atau studi, ini jalur tercepat ke siaran {t} langsungnya.',
    ],
    closer: [
      'Tandai halaman ini atau gunakan tautan di bawah untuk terus menjelajahi {c}.',
      'Simpan yang Anda suka ke favorit — sisa katalog {c} hanya satu klik lagi.',
      'Setelah selesai, tautan terkait membawa Anda ke lebih banyak kanal {t} dan negara lain.',
    ],
    headings: { about: 'Tentang {s}', watch: 'Menonton {s} online', who: 'Siapa yang menonton {s}' },
    titles: {
      country: 'Nonton TV {c} Live Gratis Online | CartoTV',
      genre: 'Kanal {s} Live Gratis Online | CartoTV',
      countryGenre: 'Kanal {s} dari {c} Live Gratis | CartoTV',
      channel: '{s} Live – {c} | CartoTV',
    },
    descs: {
      country: 'Tonton TV {c} gratis dan langsung: berita, olahraga, dan hiburan di peramban, tanpa pendaftaran.',
      genre: 'Kanal {t} live gratis dari seluruh dunia. Langsung diputar, tanpa akun dan tanpa langganan.',
      countryGenre: 'Kanal {t} dari {c} live dan gratis, terkumpul di satu tempat dan siap diputar.',
      channel: 'Tonton {s} live gratis dari {c}. Siaran {t} langsung diputar, tanpa daftar.',
    },
  },

  ru: {
    intro: [
      '{s} собирает бесплатные {t}-каналы из страны {c}, которые можно смотреть прямо сейчас в браузере.',
      'Эта страница объединяет прямые {t}-трансляции, связанные с {c}, чтобы вы запустили {s} одним щелчком.',
      'Всё, что перечислено в разделе {s}, — это живой {t}-сигнал из {c}: без аккаунта и без установки приложений.',
    ],
    offering: [
      'В подборке и крупные национальные вещатели, и небольшие региональные станции: прямые включения, студийные разговоры и программы местного производства.',
      'Сетка закрывает весь день: утренние выпуски, дневные журналы, прайм-тайм и ночные повторы — ровно так, как это выходит в эфир там.',
      'Здесь есть и сети, которые в {c} знает каждый, и нишевые каналы, редко покидающие свой рынок.',
    ],
    access: [
      'Трансляции идут в браузере на компьютере, телефоне и Smart TV — без приложения, без подписки и без региональных блокировок.',
      'Это открытые сигналы, распространяемые через интернет, поэтому они работают везде, где есть соединение.',
      'Ничего не спрятано за платной стеной: нажмите «play», и эфир начнётся.',
    ],
    platform: [
      'CartoTV индексирует более 10 000 таких каналов из 179 стран и держит их доступными для поиска в одном месте.',
      'На CartoTV эта же страница ведёт дальше — к другим жанрам из {c} и к похожим каналам в других странах.',
      'CartoTV добавляет избранное, мгновенный поиск и трёхмерный глобус, который можно вращать, переходя между странами.',
    ],
    audience: [
      'Сюда часто заходят выходцы из {c}, живущие за границей, изучающие язык, журналисты и все, кому интересно, как {t} подаётся вне привычных мировых медиа.',
      'Диаспора, путешественники и исследователи пользуются такими страницами, чтобы оставаться рядом с {c} без кабельного договора.',
      'Если вы следите за {c} по работе, из-за семьи или ради учёбы, это самый быстрый путь к её живому {t}-эфиру.',
    ],
    closer: [
      'Добавьте страницу в закладки или переходите по ссылкам ниже, чтобы исследовать {c} дальше.',
      'Сохраните понравившееся в избранное — остальной каталог {c} в одном щелчке.',
      'Когда закончите, связанные ссылки приведут к другим {t}-каналам и другим странам.',
    ],
    headings: { about: 'О {s}', watch: 'Как смотреть {s} онлайн', who: 'Кто смотрит {s}' },
    titles: {
      country: 'Смотреть ТВ {c} онлайн бесплатно | CartoTV',
      genre: 'Бесплатные {s}-каналы онлайн | CartoTV',
      countryGenre: 'Бесплатные {s}-каналы из {c} онлайн | CartoTV',
      channel: '{s} в прямом эфире – {c} | CartoTV',
    },
    descs: {
      country: 'Смотрите ТВ страны {c} бесплатно и в прямом эфире: новости, спорт и развлечения прямо в браузере, без регистрации.',
      genre: 'Бесплатные {t}-каналы со всего мира в прямом эфире. Мгновенный запуск, без аккаунта и подписки.',
      countryGenre: 'Бесплатные {t}-каналы из {c} в прямом эфире — все в одном месте и готовы к просмотру.',
      channel: 'Смотрите {s} бесплатно и в прямом эфире из {c}. {t}-эфир запускается сразу, без регистрации.',
    },
  },
};

export const COPY_LANGS = Object.keys(PACKS) as CopyLang[];

export const isCopyLang = (l?: string): l is CopyLang =>
  !!l && Object.prototype.hasOwnProperty.call(PACKS, l);

export const resolveCopyLang = (l?: string): CopyLang => (isCopyLang(l) ? l : 'en');

// FNV-1a 32-bit — stable across engines, so SSR and hydration agree.
const hash = (s: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
};

const pick = <T>(bank: T[], seed: number, offset: number): T =>
  bank[((seed >>> (offset % 8)) + offset * 7919) % bank.length]!;

const fill = (tpl: string, v: CopyVars): string =>
  tpl
    .replace(/\{s\}/g, v.s)
    .replace(/\{c\}/g, v.c)
    .replace(/\{t\}/g, v.t)
    .replace(/\{n\}/g, String(v.n ?? ''));

export interface CopyParagraph {
  heading: string;
  body: string;
}

export interface LocalizedCopy {
  title: string;
  description: string;
  paragraphs: CopyParagraph[];
}

export type CopyPageType = 'country' | 'genre' | 'countryGenre' | 'channel';

/**
 * Build a localized, page-unique long-form block (~180 words) plus a
 * localized title and meta description.
 *
 * @param seedKey Stable per-page key (slug path). Drives variant selection.
 */
export function buildLocalizedCopy(params: {
  lang?: string;
  pageType: CopyPageType;
  seedKey: string;
  vars: CopyVars;
}): LocalizedCopy {
  const lang = resolveCopyLang(params.lang);
  const pack = PACKS[lang];
  const { vars, seedKey, pageType } = params;
  const seed = hash(`${lang}:${pageType}:${seedKey}`);

  const paragraphs: CopyParagraph[] = [
    {
      heading: fill(pack.headings.about, vars),
      body: [pick(pack.intro, seed, 1), pick(pack.offering, seed, 2)].map((s) => fill(s, vars)).join(' '),
    },
    {
      heading: fill(pack.headings.watch, vars),
      body: [pick(pack.access, seed, 3), pick(pack.platform, seed, 4)].map((s) => fill(s, vars)).join(' '),
    },
    {
      heading: fill(pack.headings.who, vars),
      body: [pick(pack.audience, seed, 5), pick(pack.closer, seed, 6)].map((s) => fill(s, vars)).join(' '),
    },
  ];

  return {
    title: fill(pack.titles[pageType], vars),
    description: fill(pack.descs[pageType], vars),
    paragraphs,
  };
}

/** Localized H1 for each page type — kept separate from the <title>. */
export function buildLocalizedHeading(params: {
  lang?: string;
  pageType: CopyPageType;
  vars: CopyVars;
}): string {
  const lang = resolveCopyLang(params.lang);
  const { vars, pageType } = params;
  const H: Record<CopyLang, Record<CopyPageType, string>> = {
    en: {
      country: 'Watch {c} TV channels live and free',
      genre: 'Watch free live {t} TV channels',
      countryGenre: 'Free {t} TV channels from {c}',
      channel: 'Watch {s} live — free stream from {c}',
    },
    es: {
      country: 'Ver canales de TV de {c} en directo y gratis',
      genre: 'Canales de {t} en directo y gratis',
      countryGenre: 'Canales de {t} de {c} gratis y en directo',
      channel: 'Ver {s} en directo: señal gratuita desde {c}',
    },
    fr: {
      country: 'Regarder les chaînes de {c} en direct et gratuitement',
      genre: 'Chaînes {t} en direct et gratuites',
      countryGenre: 'Chaînes {t} de {c} en direct et gratuites',
      channel: 'Regarder {s} en direct — flux gratuit depuis {c}',
    },
    de: {
      country: '{c} TV-Sender live und kostenlos ansehen',
      genre: 'Kostenlose {t}-Sender im Livestream',
      countryGenre: 'Kostenlose {t}-Sender aus {c} live',
      channel: '{s} live ansehen — kostenloser Stream aus {c}',
    },
    pt: {
      country: 'Assistir canais de TV de {c} ao vivo e grátis',
      genre: 'Canais de {t} ao vivo e grátis',
      countryGenre: 'Canais de {t} de {c} ao vivo e grátis',
      channel: 'Assistir {s} ao vivo — transmissão grátis de {c}',
    },
    ar: {
      country: 'مشاهدة قنوات {c} بثًا مباشرًا ومجانًا',
      genre: 'قنوات {t} بثًا مباشرًا ومجانًا',
      countryGenre: 'قنوات {t} من {c} بثًا مباشرًا ومجانًا',
      channel: 'مشاهدة {s} مباشرة — بث مجاني من {c}',
    },
    zh: {
      country: '免费在线观看{c}电视频道直播',
      genre: '免费观看{t}频道直播',
      countryGenre: '来自{c}的免费{t}频道直播',
      channel: '观看 {s} 直播 — 来自{c}的免费信号',
    },
    hi: {
      country: '{c} के टीवी चैनल लाइव और मुफ़्त देखें',
      genre: 'मुफ़्त {t} टीवी चैनल लाइव देखें',
      countryGenre: '{c} के मुफ़्त {t} टीवी चैनल',
      channel: '{s} लाइव देखें — {c} से मुफ़्त स्ट्रीम',
    },
    sw: {
      country: 'Tazama vituo vya TV vya {c} moja kwa moja na bure',
      genre: 'Tazama vituo vya {t} moja kwa moja bila malipo',
      countryGenre: 'Vituo vya {t} kutoka {c} bure na moja kwa moja',
      channel: 'Tazama {s} moja kwa moja — matangazo bure kutoka {c}',
    },
    id: {
      country: 'Nonton kanal TV {c} live dan gratis',
      genre: 'Nonton kanal {t} live gratis',
      countryGenre: 'Kanal {t} gratis dari {c}',
      channel: 'Nonton {s} live — siaran gratis dari {c}',
    },
    ru: {
      country: 'Смотреть телеканалы {c} онлайн и бесплатно',
      genre: 'Смотреть бесплатные {t}-каналы онлайн',
      countryGenre: 'Бесплатные {t}-каналы из {c} онлайн',
      channel: 'Смотреть {s} в прямом эфире — бесплатный сигнал из {c}',
    },
  };
  return fill(H[lang][pageType], vars);
}

/** Localized phrase used as the "country" slot on worldwide genre pages. */
const WORLD: Record<CopyLang, string> = {
  en: '179 countries',
  es: '179 países',
  fr: '179 pays',
  de: '179 Ländern',
  pt: '179 países',
  ar: '179 دولة',
  zh: '179 个国家',
  hi: '179 देशों',
  sw: 'nchi 179',
  id: '179 negara',
  ru: '179 стран',
};

export const worldTerm = (lang?: string): string => WORLD[resolveCopyLang(lang)];
