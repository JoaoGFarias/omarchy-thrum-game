// Shift 3. The one idea: a hall of looms with lanes between them. Bolts roll along the lanes; among the dummies some are not.
const store = { ceiling: 3.8, light: 0.42, wall: 'plank', ground: 'boards', beams: true }, looms = [];
for (const z of [11, 15, 19, 23]) for (const x of [10, 15, 24, 29]) looms.push([x, z, x + 2, z + 1]);
export default {
  id: 'weaving-shed', name: ['Weaving Shed', 'Galpão de tecelagem', 'Nave de tejido', 'Atelier de tissage', 'Webhalle', '织造车间'], size: [42, 34], seed: 33, face: 'north',
  rooms: [
    ['a', [18, 29, 23, 32], { floor: 0, ceiling: 3.6, light: 0.48, wall: 'tile', ground: 'flags', dye: 'green' }],
    ['h', [8, 9, 33, 27], { floor: 0, ceiling: 6.4, light: 0.42, wall: 'brick', ground: 'boards', dye: 'cyan', beams: true, name: ['Loom floor', 'Piso dos teares', 'Planta de telares', 'Salle des métiers', 'Webstuhlsaal', '织机大厅'] }],
    ['n', looms, { floor: 0.9, ceiling: 6.4, light: 0.42, machine: 'loom' }],
    ['p', [2, 18, 6, 27], { ...store, floor: 0, dye: 'magenta', name: ['Beam store', 'Depósito de urdume', 'Almacén de urdimbre', 'Réserve d’ensouples', 'Kettbaumlager', '经轴仓'] }],
    ['q', [2, 9, 6, 16], { ...store, floor: 0, wall: 'plaster', dye: 'orange', name: ['Reed hooks', 'Sala dos pentes', 'Sala de peines', 'Salle des peignes', 'Blattstecherei', '穿筘间'] }],
    ['r', [35, 18, 40, 27], { ...store, floor: 0, dye: 'blue', name: ['Cloth store', 'Depósito de tecido', 'Almacén de telas', 'Réserve d’étoffes', 'Tuchlager', '布仓'] }],
    ['o', [35, 8, 40, 16], { ...store, floor: 0, wall: 'plaster', dye: 'yellow', name: ['Fitting room', 'Sala de provas', 'Sala de pruebas', 'Salon d’essayage', 'Anprobe', '试衣间'] }],
    ['s', [8, 29, 16, 32], { ...store, floor: 0, wall: 'tile', ground: 'flags', dye: 'green' }], ['t', [25, 29, 33, 32], { ...store, floor: 0, wall: 'tile', ground: 'flags', dye: 'green' }],
    ['j', [26, 4, 32, 7], { floor: 0, ceiling: 3.4, light: 0.2, wall: 'plank', ground: 'boards' }],
    ['x', [17, 3, 24, 7], { floor: 0, ceiling: 4.4, light: 0.45, wall: 'tile', ground: 'flags', dye: 'green' }], ['X', [19, 1, 22, 2], { exit: true, floor: 0, ceiling: 4.4, light: 0.9, wall: 'tile', ground: 'flags', dye: 'green' }],
    ['e', [2, 4, 6, 7], { floor: 0, ceiling: 3, light: 0.5, wall: 'plaster', ground: 'boards', dye: 'yellow', secret: true }], ['f', [10, 4, 15, 7], { floor: 0, ceiling: 3, light: 0.5, wall: 'plaster', ground: 'boards', dye: 'yellow', secret: true }], ['g', [35, 29, 40, 32], { floor: 0, ceiling: 3, light: 0.5, wall: 'plaster', ground: 'boards', dye: 'yellow', secret: true }],
  ],
  doors: [
    ['A', [20, 28, 21, 28], { door: 'plain' }], ['B', [17, 30], { door: 'plain' }], ['C', [24, 30], { door: 'plain' }], ['D', [12, 28], { door: 'plain' }], ['E', [29, 28], { door: 'plain' }], ['F', [7, 22], { door: 'plain' }], ['G', [4, 17], { door: 'plain' }], ['I', [7, 13], { door: 'plain' }], ['J', [34, 22], { door: 'plain' }], ['K', [37, 17, 38, 17], { door: 'plain' }],
    ['H', [20, 8, 21, 8], { door: 'knot', height: 3.2 }], ['L', [34, 13], { door: 'shut' }], ['M', [28, 8, 29, 8], { door: 'shut' }],
    ['P', [4, 8], { door: 'plain', secret: true }], ['Q', [12, 8], { door: 'plain', secret: true }], ['R', [34, 30], { door: 'plain', secret: true }],
  ],
  marks: [[20, 31, '@'], [19, 30, 't'], [22, 30, 'W'], [23, 32, 'G'], [18, 29, 'p'], [18, 32, '1'], [38, 9, 'X'], [4, 14, 'U'], [4, 11, 'u'], [21, 5, '3'], [3, 5, 'L'], [5, 5, 'p'], [11, 5, 'u'], [13, 5, 'L'], [14, 6, 's'], [36, 30, 'p'], [38, 30, 'w'], [39, 31, 'L'], [36, 10, 'd'], [40, 10, 'x'], [36, 13, 'x'], [40, 14, 'D'], [36, 15, 'x'], [28, 5, 'b'], [30, 6, 'c'], [27, 6, 'v']],
  strew: [['h', '2258251i'], ['p', '61'], ['q', '41'], ['r', '82'], ['o', '11'], ['s', '3'], ['t', '3'], ['j', '7'],
    ['s', 'rrntsl'], ['t', 'rrvVtl'], ['p', 'rcrnvvhwtslx'], ['q', 'orHwllt'], ['r', 'bcrntwsplL'], ['o', 'xwltl'], ['h', 'bBrrrrqnnncHdkxxxxxxvvVVhttttwwwssllllppLu'], ['x', 'tl'], ['a', 'l']],
  events: [
    [{ enter: 'a' }, [['I kept every loom on this floor. Now they are weaving without a weaver.', 'Eu cuidava de todos os teares deste piso. Agora tecem sem tecelão.', 'Yo cuidaba todos los telares de esta planta. Ahora tejen sin tejedor.', 'J’entretenais tous les métiers de cette salle. Ils tissent maintenant sans tisserand.', 'Ich habe jeden Webstuhl in diesem Saal gewartet. Jetzt weben sie ohne Weber.', '从前这层的每台织机都归我照管。如今没有织工，它们却在织布。']]],
    [{ enter: 'r' }, [['When a roll of cloth lines itself up with you, get out of its lane.', 'Quando um rolo de pano se alinhar com você, saia do corredor dele.', 'Cuando un rollo de tela se alinee contigo, sal de su camino.', 'Quand un rouleau d’étoffe s’aligne sur vous, quittez son allée.', 'Wenn sich ein Stoffballen auf dich ausrichtet, geh aus seiner Bahn.', '布卷对准你时，赶紧离开它的过道。']]],
    [{ enter: 'o' }, [['Tailor’s dummies. Count the ones with pins for fingers.', 'Manequins de alfaiate. Conte os que têm alfinetes no lugar dos dedos.', 'Maniquíes de sastre. Cuenta los que tienen alfileres por dedos.', 'Des mannequins de tailleur. Comptez ceux qui ont des épingles pour doigts.', 'Schneiderpuppen. Zähl die, die Nadeln statt Finger haben.', '裁缝用的人台。数数哪些的手指是大头针。']]],
    [{ take: 'knot' }, [{ open: 'L' }, { open: 'M' }, { wake: 'j' }, ['The knot card. The cloth on these looms has our street on it. My sister’s door, and somebody in it.', 'O cartão do nó. O pano nestes teares mostra a nossa rua. A porta da minha irmã, e alguém nela.', 'La tarjeta del nudo. La tela de estos telares lleva nuestra calle. La puerta de mi hermana, y alguien en ella.', 'La carte du nœud. L’étoffe de ces métiers montre notre rue. La porte de ma sœur, et quelqu’un sur le seuil.', 'Die Knotenkarte. Auf dem Tuch dieser Webstühle ist unsere Straße. Die Tür meiner Schwester, und jemand steht darin.', '绳结卡。这些织机上的布织着我们那条街。我姐妹家的门口，还站着一个人。']]],
  ],
};
