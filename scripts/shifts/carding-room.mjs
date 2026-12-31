// Shift 2. The one idea: lint burns. It is a danger beside you and a weapon beside them.
const hall = { floor: 0, ceiling: 5.6, light: 0.42, wall: 'brick', ground: 'boards', dye: 'orange', beams: true };
export default {
  id: 'carding-room', name: ['Carding Room', 'Sala de cardar', 'Sala de cardado', 'Salle de cardage', 'Kardiersaal', '梳棉车间'], size: [40, 32], seed: 22,
  rooms: [
    ['a', [2, 13, 7, 18], { floor: 0, ceiling: 3.6, light: 0.48, wall: 'tile', ground: 'flags', dye: 'green', name: ['Shed passage', 'Passagem do galpão', 'Pasillo de la nave', 'Passage de l’atelier', 'Hallengang', '车间通道'] }],
    ['c', [9, 8, 26, 21], { ...hall, name: ['Carding hall', 'Salão de cardar', 'Nave de cardado', 'Grande salle de cardage', 'Große Kardierhalle', '梳棉大厅'] }],
    ['m', [[12, 11, 14, 12], [12, 16, 14, 17], [21, 11, 23, 12], [21, 16, 23, 17]], { floor: 1, ceiling: 5.6, light: 0.42, machine: 'loom' }],
    ['w', [2, 20, 7, 29], { floor: 0, ceiling: 3.4, light: 0.4, wall: 'plank', ground: 'boards', dye: 'yellow', beams: true, name: ['Willow room', 'Sala do abridor', 'Sala del diablo', 'Salle du loup', 'Wolfraum', '开棉间'] }],
    ['s', [9, 23, 20, 29], { floor: 0, ceiling: 4, light: 0.42, wall: 'brick', ground: 'boards', dye: 'cyan', beams: true, name: ['Scutching room', 'Sala do batedor', 'Sala de batanes', 'Salle des batteurs', 'Schlagraum', '清棉间'] }],
    ['r', [22, 23, 26, 29], { floor: 0.5, ceiling: 4, light: 0.4, wall: 'tile', ground: 'flags', dye: 'green' }],
    ['b', [28, 18, 37, 29], { floor: 1, ceiling: 5.4, light: 0.4, wall: 'brick', ground: 'boards', dye: 'blue', beams: true, name: ['Lap store', 'Depósito de mantas', 'Almacén de napas', 'Réserve des nappes', 'Wickellager', '棉卷仓'] }],
    ['k', [[31, 21, 32, 22], [34, 25, 35, 26], [30, 26, 30, 27]], { floor: 2.4, ceiling: 5.4, light: 0.4, machine: 'bales' }],
    ['l', [28, 8, 37, 16], { floor: 1, ceiling: 4.8, light: 0.5, wall: 'plaster', ground: 'boards', dye: 'red', name: ['Card setters', 'Oficina das cardas', 'Taller de cardas', 'Atelier des cardes', 'Kardensetzerei', '针布间'] }],
    ['j', [28, 2, 31, 6], { floor: 1, ceiling: 4, light: 0.2, wall: 'plank', ground: 'boards' }],
    ['x', [14, 3, 21, 6], { floor: 0, ceiling: 4.4, light: 0.45, wall: 'tile', ground: 'flags', dye: 'green' }], ['X', [16, 1, 19, 2], { exit: true, floor: 0, ceiling: 4.4, light: 0.9, wall: 'tile', ground: 'flags', dye: 'green' }],
    ['e', [9, 2, 12, 6], { floor: 0, ceiling: 3, light: 0.5, wall: 'plaster', ground: 'boards', dye: 'yellow', secret: true }], ['f', [23, 2, 26, 6], { floor: 0, ceiling: 3, light: 0.5, wall: 'plaster', ground: 'boards', dye: 'yellow', secret: true }], ['g', [33, 2, 37, 6], { floor: 1, ceiling: 4, light: 0.5, wall: 'plaster', ground: 'boards', dye: 'yellow', secret: true }],
  ],
  doors: [
    ['A', [8, 15, 8, 16], { door: 'plain' }], ['B', [4, 19, 5, 19], { door: 'plain' }], ['C', [8, 25, 8, 26], { door: 'plain' }], ['D', [14, 22, 15, 22], { door: 'plain' }], ['E', [21, 26], { door: 'plain' }], ['F', [27, 26], { door: 'plain', floor: 0.5 }], ['G', [32, 17, 33, 17], { door: 'plain', floor: 1 }],
    ['H', [17, 7, 18, 7], { door: 'hook', height: 3.2 }], ['I', [27, 13], { door: 'shut', floor: 0.5 }], ['J', [29, 7, 30, 7], { door: 'shut', floor: 1 }], ['K', [24, 22], { door: 'shut' }],
    ['P', [11, 7], { door: 'plain', secret: true }], ['Q', [24, 7], { door: 'plain', secret: true }], ['R', [35, 7], { door: 'plain', secret: true, floor: 1 }],
  ],
  marks: [[3, 15, '@'], [6, 14, 't'], [6, 17, 's'], [14, 26, 'W'], [35, 9, 'J'], [17, 4, '3'], [5, 16, '1'], [10, 4, 'p'], [11, 3, 'L'], [24, 4, 'u'], [25, 3, 'w'], [35, 4, 'L'], [34, 3, 's'], [36, 3, 'w'], [33, 12, 'k'], [29, 4, 'c'], [30, 4, 'N']],
  strew: [['c', '2245iiii'], ['w', '14'], ['s', '514ii'], ['r', '3'], ['b', '8812i'], ['l', '716'],
    ['w', 'rrvvvVtslle'], ['s', 'rrnovvvVhwwtlp'], ['c', 'rrrroqnnvvvvvvVVVcNHttsswlpwll'], ['r', 'rnvvVtw'], ['b', 'corrnNvvvVhQttwwsllLe'], ['l', 'rrovvnHtwsllp'], ['j', 'rrvv'], ['x', 'tl'], ['a', 'l']],
  events: [
    [{ enter: 'a' }, [['Carding combs the cotton straight. Lint gets everywhere, and one spark is enough.', 'A carda penteia o algodão. A felpa entra em tudo, e basta uma faísca.', 'La carda peina el algodón. La pelusa se mete en todo, y basta una chispa.', 'Le cardage peigne le coton. La bourre se met partout, et une étincelle suffit.', 'Beim Kardieren wird die Baumwolle gekämmt. Fusseln kriechen überallhin, und ein Funke genügt.', '梳棉把棉花理顺。飞絮无孔不入，一点火星就够了。']]],
    [{ enter: 'c' }, [['Those knots of fluff have eyes. Shoot one while it is beside the others.', 'Esses novelos têm olhos. Atire em um enquanto está perto dos outros.', 'Esas bolas de pelusa tienen ojos. Dispara a una cuando esté junto a las demás.', 'Ces flocons ont des yeux. Tirez sur l’un quand il est près des autres.', 'Diese Flusen haben Augen. Schieß auf eine, wenn sie neben den anderen ist.', '那些棉团长着眼睛。趁它们挨在一起时打一个。']]],
    [{ take: 'hook' }, [{ open: 'I' }, { open: 'J' }, { open: 'K' }, { wake: 'j' }, ['The hook card. The setters’ door has come off its bolt, and I am not alone.', 'O cartão do gancho. A porta da oficina destravou, e não estou só.', 'La tarjeta del gancho. La puerta del taller se ha soltado, y no hay solo silencio aquí.', 'La carte du crochet. La porte de l’atelier s’est déverrouillée, et il y a du monde.', 'Die Hakenkarte. Die Tür der Setzerei ist entriegelt, und hier ist noch jemand.', '钩子卡。针布间的门闩开了，这里不止我一个。']]],
    [{ dead: 'carder' }, [['It had a name tape in its collar. Mr Ogden, second carder. He taught me to whistle for the hoist.', 'Tinha uma etiqueta na gola. Sr. Ogden, segundo cardador. Ele me ensinou a assobiar para o elevador.', 'Llevaba una cinta con el nombre en el cuello. Señor Ogden, segundo cardador. Me enseñó a silbar para llamar al montacargas.', 'Une étiquette dans le col. M. Ogden, second cardeur. Il m’a appris à siffler pour le monte-charge.', 'Im Kragen war ein Namensband. Herr Ogden, zweiter Kardierer. Von ihm habe ich gelernt, nach dem Aufzug zu pfeifen.', '它的领子里缝着名条：奥格登先生，二等梳棉工。是他教我吹口哨叫升降机的。']]],
  ],
};
