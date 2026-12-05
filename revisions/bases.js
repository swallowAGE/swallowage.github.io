/*
  « Les bases » : une porte d'entrée douce dans un domaine difficile.
  Pour chaque étape (un chapitre du domaine) : l'essentiel en quelques phrases simples,
  puis quelques questions faciles, avec une explication « en clair ».
  Tout vient des supports de cours (fiches des séances 1 à 4 d'économie de la santé).

  Mêmes formes de questions que dans domaines.js :
    Vrai/faux : { q: "énoncé", vrai: true, e: "explication" }
    QCM       : { q: "énoncé", o: ["BONNE RÉPONSE", "autre", "autre", "autre"], e: "explication" }
  Ajouter les nouvelles questions à la fin d'une étape (le quiz les repère par leur rang).
*/
window.BASES = {
sante: [
  {
    c: "intro",
    titre: "Pourquoi un économiste parle de santé",
    essentiel: [
      "L'économie, c'est la science des <b>choix</b> : on a des ressources limitées (argent, temps, soignants) et des besoins qui, eux, n'ont pas de limite. Il faut donc choisir.",
      "En santé, on ne peut pas tout financer. Exemple du cours : avec un même budget, l'OMS doit-elle payer la prévention du VIH ou les traitements ? C'est un choix économique.",
      "L'économie de la santé est née quand les dépenses de santé ont beaucoup augmenté alors que la croissance ralentissait.",
      "Deux mots à connaître : <b>micro</b>économie = le comportement d'une personne ou d'un établissement ; <b>macro</b>économie = l'économie dans son ensemble (les grands chiffres du pays)."
    ],
    questions: [
      { q: "L'économie est la science des choix face à des ressources rares.", vrai: true,
        e: "<b>En clair :</b> on ne peut pas tout avoir, donc on choisit. C'est la définition de Robbins (1932) : des moyens rares, des usages possibles multiples, et des arbitrages à faire." },
      { q: "En santé, pourquoi faut-il faire des choix ?", o: ["Parce que l'argent et les moyens ne suffisent pas à tout financer", "Parce que les médecins le décident seuls", "Parce que la santé n'a aucun coût", "Parce que les patients refusent de se soigner"],
        e: "<b>En clair :</b> les besoins de santé sont presque sans limite, mais le budget, lui, est limité. Il faut donc arbitrer, par exemple entre prévention et traitement." },
      { q: "Pour l'OMS, la santé, c'est seulement l'absence de maladie.", vrai: false,
        e: "<b>En clair :</b> pour l'OMS, la santé est « un état complet de bien-être physique, mental et social ». « L'absence de maladie », c'est l'autre approche, dite <b>biomédicale</b>." },
      { q: "Étudier comment UN médecin organise ses consultations, c'est de la...", o: ["Microéconomie", "Macroéconomie", "Comptabilité", "Médecine"],
        e: "<b>En clair :</b> micro = petit = une personne, un ménage, un établissement. Macro = grand = le pays entier, avec ses grands chiffres." },
      { q: "Suivre l'évolution des dépenses de santé de toute la France, c'est de la macroéconomie.", vrai: true,
        e: "<b>En clair :</b> on regarde l'ensemble du pays et ses grands agrégats, donc c'est de la macroéconomie." },
      { q: "« L'État devrait rembourser davantage les lunettes. » Cette phrase donne...", o: ["Un avis sur ce qu'il faudrait faire", "Un simple constat chiffré", "Une loi de l'économie", "Un résultat de comptabilité"],
        e: "<b>En clair :</b> le mot « devrait » montre un jugement, un avis : c'est l'économie <b>normative</b>. Un constat (« les cadres consultent plus de spécialistes ») relève de l'économie <b>positive</b>." }
    ]
  },
  {
    c: "outils",
    titre: "La santé, les soins, et comment juger un système",
    essentiel: [
      "Ne pas confondre la <b>santé</b> et les <b>soins</b>. La santé est un capital (Grossman) : elle s'use avec le temps et on l'entretient. Elle ne s'achète pas.",
      "Les <b>soins</b>, eux, s'achètent (ils ont un prix). Ils servent à entretenir ou réparer la santé : on demande des soins parce qu'on veut être en bonne santé.",
      "Pour juger un système de santé, le cours donne 3 critères : l'<b>efficacité</b> (est-ce que le soin améliore la santé ?), l'<b>efficience</b> (le faire au moindre coût) et l'<b>équité</b> (est-ce juste ?).",
      "Astuce pour l'équité : <b>horizontale = soins</b> (même besoin, même traitement), <b>verticale = financement</b> (on paie selon ses moyens)."
    ],
    questions: [
      { q: "Selon Grossman, la santé est comme un capital qui s'use avec le temps et qu'on entretient.", vrai: true,
        e: "<b>En clair :</b> on naît avec un « stock » de santé, qui diminue avec l'âge et les accidents de la vie. La prévention et les soins servent à l'entretenir." },
      { q: "Qu'est-ce qui a un prix et s'achète ?", o: ["Les soins", "La santé", "Le bien-être", "Le capital santé"],
        e: "<b>En clair :</b> on ne peut pas acheter la santé, mais on peut acheter des soins (une consultation, un médicament). Les soins sont un <b>moyen</b> d'avoir la santé." },
      { q: "On demande des soins parce qu'on veut être en bonne santé.", vrai: true,
        e: "<b>En clair :</b> personne ne veut une consultation pour elle-même. La demande de soins <b>découle</b> du désir d'être en bonne santé : on dit qu'elle est « dérivée »." },
      { q: "Soigner aussi bien en dépensant moins, c'est être...", o: ["Efficient", "Équitable", "Rentable à tout prix", "Normatif"],
        e: "<b>En clair :</b> l'efficience, c'est le meilleur résultat au moindre coût. L'efficacité, elle, regarde seulement si le soin améliore la santé." },
      { q: "« Même besoin de soins, même traitement pour tout le monde. » C'est l'équité...", o: ["Horizontale", "Verticale", "Financière", "Rawlsienne"],
        e: "<b>En clair :</b> horizontale = soins, on traite pareil les personnes dans la même situation. Verticale = financement, chacun paie selon ses moyens." },
      { q: "Faire cotiser davantage ceux qui gagnent plus, c'est l'équité verticale.", vrai: true,
        e: "<b>En clair :</b> verticale = financement : des personnes aux revenus différents contribuent différemment." }
    ]
  },
  {
    c: "marche",
    titre: "Pourquoi le marché des soins n'est pas un marché comme les autres",
    essentiel: [
      "Sur un marché « parfait », le prix suffit à tout régler : beaucoup de vendeurs, des clients bien informés, des produits identiques. En santé, presque rien de cela n'est vrai.",
      "Le patient en sait beaucoup moins que le médecin : c'est l'<b>asymétrie d'information</b>. Il ne peut pas vraiment juger seul de quels soins il a besoin.",
      "Le médecin peut influencer la quantité de soins consommés : c'est la <b>demande induite</b> (Evans, 1974).",
      "Arrow (1963) l'a montré : le marché des soins fonctionne mal tout seul, donc l'<b>État doit intervenir</b> (diplômes, prix fixés, remboursements)."
    ],
    questions: [
      { q: "En santé, le patient en sait en général moins que le médecin sur ce dont il a besoin.", vrai: true,
        e: "<b>En clair :</b> c'est l'asymétrie d'information. Elle explique pourquoi on ne peut pas laisser le marché fonctionner tout seul." },
      { q: "Quand le médecin influence la quantité de soins que le patient consomme, on parle de...", o: ["Demande induite", "Concurrence parfaite", "Équité horizontale", "Ticket modérateur"],
        e: "<b>En clair :</b> c'est l'offre (le médecin) qui crée en partie la demande. Cette idée vient d'Evans (1974)." },
      { q: "Selon Arrow (1963), le marché des soins fonctionne mal tout seul, ce qui justifie l'intervention de l'État.", vrai: true,
        e: "<b>En clair :</b> c'est le texte fondateur. Comme le marché est « défaillant », l'État encadre : diplômes, prix administrés, assurance maladie." },
      { q: "Pourquoi n'importe qui ne peut pas s'installer comme médecin ?", o: ["Parce qu'il faut un diplôme et suivre une réglementation", "Parce que les prix sont libres", "Parce qu'il y a trop de patients", "Parce que les soins sont gratuits"],
        e: "<b>En clair :</b> diplôme, longues études, numérus clausus : ce sont des barrières à l'entrée. Elles protègent le patient, qui ne peut pas juger seul la qualité d'un médecin." },
      { q: "En France, le prix d'une consultation est en général fixé par l'administration, pas par le jeu de l'offre et de la demande.", vrai: true,
        e: "<b>En clair :</b> ce sont des prix « administrés ». Sur un marché classique, c'est la rencontre entre l'offre et la demande qui fixe le prix." },
      { q: "La vaccination protège aussi les personnes non vaccinées autour de soi. C'est...", o: ["Une externalité", "Une franchise", "Un monopole", "Une demande induite"],
        e: "<b>En clair :</b> une externalité, c'est un effet sur les autres. Se faire vacciner profite aussi à son entourage : c'est un des arguments d'Arrow pour l'intervention publique." }
    ]
  },
  {
    c: "protec",
    titre: "La protection sociale en France",
    essentiel: [
      "La Sécurité sociale est créée en <b>1945</b> pour protéger chacun contre les risques de la vie : maladie, accident du travail, vieillesse, famille…",
      "Deux grands modèles. <b>Bismarck</b> (Allemagne) : on est couvert parce qu'on a cotisé, c'est une assurance. <b>Beveridge</b> (Royaume-Uni) : tout le monde est couvert, financé par l'impôt.",
      "La France est partie du modèle de Bismarck, puis s'est rapprochée de Beveridge : couverture de presque toute la population, et de plus en plus d'impôt (la <b>CSG</b>, créée en 1991).",
      "Assurance (on a cotisé, ex. la retraite) ≠ assistance (on n'a pas cotisé mais on a peu de ressources, ex. le RSA)."
    ],
    questions: [
      { q: "La Sécurité sociale a été créée en...", o: ["1945", "1996", "1991", "2016"],
        e: "<b>En clair :</b> l'ordonnance du 4 octobre 1945 crée la Sécurité sociale. 1991, c'est la CSG ; 1996, les ordonnances Juppé ; 2016, la PUMa." },
      { q: "Dans le modèle de Bismarck, on est couvert parce qu'on a cotisé.", vrai: true,
        e: "<b>En clair :</b> Bismarck = logique d'assurance, financée par les cotisations sur le travail. Beveridge = tout le monde est couvert, financé par l'impôt." },
      { q: "Le modèle de Beveridge est financé surtout par...", o: ["L'impôt", "Les cotisations des salariés", "Les mutuelles", "Les patients"],
        e: "<b>En clair :</b> Beveridge, ce sont les « 3 U » : universalité, uniformité, unité. Tout le monde est couvert, et c'est l'impôt qui paie." },
      { q: "La France s'est peu à peu rapprochée du modèle de Beveridge.", vrai: true,
        e: "<b>En clair :</b> presque toute la population est couverte de la même façon, et le financement glisse des cotisations vers l'impôt (CSG)." },
      { q: "Le RSA relève de quelle logique ?", o: ["L'assistance", "L'assurance sociale", "L'assurance privée", "La mutuelle"],
        e: "<b>En clair :</b> pour le RSA, pas besoin d'avoir cotisé : il suffit d'avoir peu de ressources. C'est de l'assistance. La retraite, elle, suppose d'avoir cotisé : c'est de l'assurance." },
      { q: "La CSG est un impôt qui finance la protection sociale.", vrai: true,
        e: "<b>En clair :</b> créée en 1991, elle porte sur tous les revenus. Elle a pris une grande place à côté des cotisations, qui sont passées de 77 % des ressources en 1981 à 54 % en 2022." }
    ]
  },
  {
    c: "comptes",
    titre: "Combien coûte la santé en France",
    essentiel: [
      "La <b>CSBM</b> (consommation de soins et biens médicaux), c'est tout ce qu'on dépense en soins : hôpital, médecins, médicaments, transports, lunettes…",
      "En 2020, elle représente <b>210 milliards d'euros</b>, soit environ 9 % de la richesse du pays (le PIB).",
      "L'<b>hôpital</b> est le premier poste : près de la moitié de la CSBM.",
      "La Sécurité sociale en paie près de <b>80 %</b>. Ce qui reste à payer pour les ménages est le plus faible d'Europe.",
      "Les dépenses de santé augmentent plus vite que la richesse du pays : progrès technique, vieillissement, enrichissement…"
    ],
    questions: [
      { q: "La CSBM, c'est la consommation de soins et de biens médicaux.", vrai: true,
        e: "<b>En clair :</b> c'est le grand chiffre de ce que les Français consomment en soins : hôpital, ville, médicaments, transports, optique…" },
      { q: "Quel est le premier poste de dépense de santé ?", o: ["L'hôpital", "Les médicaments", "Les lunettes", "Les transports"],
        e: "<b>En clair :</b> les soins hospitaliers pèsent près de la moitié de la CSBM (48,7 % en 2022). Les soins de ville viennent ensuite." },
      { q: "Qui paie la plus grande partie des soins en France ?", o: ["La Sécurité sociale", "Les patients eux-mêmes", "Les mutuelles", "Les hôpitaux"],
        e: "<b>En clair :</b> la Sécurité sociale finance près de 80 % de la CSBM. Les complémentaires (mutuelles) environ 12 %, et les ménages 6,5 % en 2020." },
      { q: "Ce qui reste à payer pour les ménages en France est parmi les plus élevés d'Europe.", vrai: false,
        e: "<b>En clair :</b> c'est l'inverse : le reste à charge français est le <b>plus faible</b> d'Europe (environ 200 € par habitant en 2020)." },
      { q: "Les dépenses de santé augmentent plus vite que la richesse du pays depuis les années 1980.", vrai: true,
        e: "<b>En clair :</b> le progrès technique, l'enrichissement de la population, le prix des soins et en partie le vieillissement font monter les dépenses plus vite que le PIB." },
      { q: "En 2020, la CSBM représente environ...", o: ["9 % du PIB", "1 % du PIB", "50 % du PIB", "25 % du PIB"],
        e: "<b>En clair :</b> 210 milliards d'euros, soit 9,1 % de la richesse produite en France en 2020 (environ 3 100 € par habitant)." }
    ]
  },
  {
    c: "demande",
    titre: "Qui consomme des soins, et pourquoi",
    essentiel: [
      "Ce qui fait le plus consommer de soins, c'est d'abord l'<b>état de santé</b> : les personnes en affection de longue durée (ALD) sont 17 % de la population mais 70 % des remboursements.",
      "On consomme plus avec l'<b>âge</b>, surtout à partir de 60-70 ans.",
      "Le <b>revenu</b> compte aussi : plus on gagne, plus on consomme de soins, surtout en ville (dentiste, lunettes, spécialistes).",
      "Avoir une <b>complémentaire</b> (mutuelle) fait consommer davantage de soins de ville, d'environ 30 %."
    ],
    questions: [
      { q: "Quel facteur fait le plus varier la consommation de soins ?", o: ["L'état de santé", "La couleur des cheveux", "Le mois de naissance", "La taille de la ville"],
        e: "<b>En clair :</b> c'est logique : on se soigne surtout quand on est malade. Les personnes en bonne santé dépensent 3,4 fois moins en ville et 5 fois moins à l'hôpital." },
      { q: "On consomme en général plus de soins en vieillissant.", vrai: true,
        e: "<b>En clair :</b> la consommation augmente avec l'âge, et elle accélère vers 60 ans à l'hôpital et 70 ans en ville." },
      { q: "Les personnes en ALD (affection de longue durée) représentent...", o: ["17 % de la population et 70 % des remboursements", "70 % de la population et 17 % des remboursements", "50 % de la population et 50 % des remboursements", "1 % de la population et 5 % des remboursements"],
        e: "<b>En clair :</b> une petite partie de la population, très malade, concentre l'essentiel des dépenses remboursées." },
      { q: "Avoir une mutuelle pousse à consommer plus de soins de ville.", vrai: true,
        e: "<b>En clair :</b> quand on est mieux remboursé, on va plus facilement chez le médecin ou le dentiste : environ +30 % de dépenses ambulatoires. Sans complémentaire, on renonce plus souvent aux soins." },
      { q: "Plus le revenu est élevé, plus on consomme de soins.", vrai: true,
        e: "<b>En clair :</b> la relation est croissante, surtout pour les soins de ville moins bien remboursés (dentaire, optique, spécialistes)." },
      { q: "La demande de soins dépend de la personne, de sa couverture, et aussi...", o: ["Du médecin", "Du hasard uniquement", "De la météo", "Du prix de l'essence"],
        e: "<b>En clair :</b> le médecin influence la quantité de soins (demande induite). La demande vient donc de trois côtés : le besoin de santé, l'assurance, et le médecin." }
    ]
  },
  {
    c: "assur",
    titre: "L'assurance santé et ses deux pièges",
    essentiel: [
      "Une assurance, c'est payer une <b>prime</b> régulière pour être protégé si un problème arrive. L'assureur <b>mutualise</b> : les primes de tous paient les soins de ceux qui tombent malades.",
      "Piège n° 1, l'<b>anti-sélection</b>, <b>avant</b> le contrat : l'assureur ne sait pas qui est en bonne ou en mauvaise santé. Si tout le monde paie pareil, les bien-portants partent et il ne reste que les gros risques.",
      "Piège n° 2, l'<b>aléa moral</b>, <b>après</b> le contrat : une fois bien assuré, on fait moins attention ou on consomme plus.",
      "Contre l'aléa moral, on fait participer le patient : <b>franchise</b>, <b>ticket modérateur</b> (la part non remboursée), participation forfaitaire de 1 €…"
    ],
    questions: [
      { q: "Le principe de l'assurance, c'est que les primes de tous paient pour ceux qui ont un problème.", vrai: true,
        e: "<b>En clair :</b> c'est la mutualisation. On ne sait pas qui tombera malade, mais on sait combien de personnes le seront en moyenne." },
      { q: "L'anti-sélection se produit...", o: ["Avant la signature du contrat", "Après la signature du contrat", "Seulement à l'hôpital", "Seulement chez les médecins"],
        e: "<b>En clair :</b> anti-sélection = avant, l'assureur ignore l'état de santé de la personne. Aléa moral = après, il ne voit pas son comportement." },
      { q: "Une fois bien assuré, on consomme plus de soins ou on fait moins attention. C'est...", o: ["L'aléa moral", "L'anti-sélection", "La mutualisation", "L'équité verticale"],
        e: "<b>En clair :</b> l'aléa moral se produit <b>après</b> le contrat : le comportement change parce qu'on est couvert." },
      { q: "Le ticket modérateur est la part du prix d'un soin qui reste à la charge du patient.", vrai: true,
        e: "<b>En clair :</b> par exemple les 30 % non remboursés d'une consultation. Faire payer un peu le patient sert à limiter l'aléa moral." },
      { q: "Pour limiter l'aléa moral, on...", o: ["Fait participer le patient (franchise, ticket modérateur)", "Rembourse tout à 100 %", "Supprime l'assurance maladie", "Augmente le nombre de médecins"],
        e: "<b>En clair :</b> si le patient paie une petite partie, il réfléchit davantage avant de consommer. Limite : cela peut gêner l'accès aux soins des plus pauvres." },
      { q: "La complémentaire santé solidaire (CSS) aide les personnes aux revenus modestes à avoir une complémentaire.", vrai: true,
        e: "<b>En clair :</b> depuis novembre 2019, la CSS remplace la CMU-C et l'ACS. Elle est gratuite ou coûte peu selon les revenus." }
    ]
  }
]
};
