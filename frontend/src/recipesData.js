export const recipesData = [
  {
    id: 1,
    name: "Omleta",
    displayName: "Omletă",
    categories: ["Mic dejun"],
    timeMinutes: 10,
    servings: 1,
    difficulty: "Usor",
    displayDifficulty: "Ușor",
    image:
      "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=900&q=80",
    tags: ["oua", "rapid", "mic dejun"],
    ingredients: [
      { name: "Oua", displayName: "Ouă", quantity: 2, unit: "buc" },
      { name: "Ulei", displayName: "Ulei", quantity: 10, unit: "ml" }
    ],
    steps: [
      "Bate ouăle într-un bol.",
      "Încinge puțin ulei într-o tigaie.",
      "Toarnă ouăle și gătește la foc mediu."
    ]
  },
  {
    id: 2,
    name: "Paste cu sos de rosii",
    displayName: "Paste cu sos de roșii",
    categories: ["Pranz", "Cina"],
    displayCategories: ["Prânz", "Cină"],
    timeMinutes: 25,
    servings: 2,
    difficulty: "Usor",
    displayDifficulty: "Ușor",
    image:
      "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=900&q=80",
    tags: ["paste", "rosii", "cina"],
    ingredients: [
      { name: "Paste", displayName: "Paste", quantity: 200, unit: "g" },
      { name: "Rosii", displayName: "Roșii", quantity: 300, unit: "g" },
      { name: "Ulei", displayName: "Ulei", quantity: 20, unit: "ml" }
    ],
    steps: [
      "Fierbe pastele conform instrucțiunilor.",
      "Pregătește sosul din roșii și ulei.",
      "Amestecă pastele cu sosul."
    ]
  },
  {
    id: 3,
    name: "Clatite simple",
    displayName: "Clătite simple",
    categories: ["Desert", "Mic dejun"],
    timeMinutes: 30,
    servings: 4,
    difficulty: "Mediu",
    displayDifficulty: "Mediu",
    image:
      "https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&w=900&q=80",
    tags: ["clatite", "lapte", "desert"],
    ingredients: [
      { name: "Lapte", displayName: "Lapte", quantity: 500, unit: "ml" },
      { name: "Oua", displayName: "Ouă", quantity: 2, unit: "buc" },
      { name: "Faina", displayName: "Făină", quantity: 250, unit: "g" },
      { name: "Zahar", displayName: "Zahăr", quantity: 30, unit: "g" },
      { name: "Ulei", displayName: "Ulei", quantity: 20, unit: "ml" }
    ],
    steps: [
      "Amestecă laptele, ouăle, făina și zahărul.",
      "Lasă compoziția câteva minute.",
      "Coace clătitele într-o tigaie încinsă."
    ]
  },
  {
    id: 4,
    name: "Peste la cuptor",
    displayName: "Pește la cuptor",
    categories: ["Pranz", "Cina"],
    displayCategories: ["Prânz", "Cină"],
    timeMinutes: 45,
    servings: 2,
    difficulty: "Mediu",
    displayDifficulty: "Mediu",
    image:
      "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=900&q=80",
    tags: ["peste", "cuptor", "cina"],
    ingredients: [
      { name: "Peste", displayName: "Pește", quantity: 500, unit: "g" },
      { name: "Ulei", displayName: "Ulei", quantity: 30, unit: "ml" },
      { name: "Cartofi", displayName: "Cartofi", quantity: 500, unit: "g" }
    ],
    steps: [
      "Pregătește peștele și condimentează-l.",
      "Taie cartofii și așază-i în tavă.",
      "Coace totul până când peștele este fraged."
    ]
  }
];