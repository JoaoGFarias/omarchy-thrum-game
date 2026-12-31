// Shift 5, the last of the first part. The one idea: a fight round one furnace, with the Foreman.
const iron = { floor: 0, ceiling: 5, light: 0.42, wall: 'brick', ground: 'iron' }, hidden = { floor: 0, ceiling: 3, light: 0.5, wall: 'plaster', ground: 'boards', dye: 'yellow', secret: true };
export default {
  id: 'boilers', name: ['Boilers', 'Caldeiras', 'Calderas', 'Chaudières', 'Kesselhaus', '锅炉房'], size: [40, 34], seed: 55, face: 'north',
  rooms: [
    ['a', [17, 29, 22, 32], { ...iron, ceiling: 3.6, wall: 'tile', ground: 'flags', dye: 'green', light: 0.48 }],
    ['f', [12, 22, 27, 27], { ...iron, dye: 'orange', name: ['Coal floor', 'Piso do carvão', 'Carbonera', 'Soute à charbon', 'Kohlenboden', '煤场'] }], ['N', [[15, 24, 16, 25], [23, 24, 24, 25]], { floor: 1.4, ceiling: 5, light: 0.42, machine: 'bales' }],
    ['b', [3, 14, 10, 27], { ...iron, dye: 'red', name: ['West boilers', 'Caldeiras do oeste', 'Calderas del oeste', 'Chaudières de l’ouest', 'Westkessel', '西锅炉'] }], ['c', [29, 14, 36, 27], { ...iron, dye: 'blue', name: ['East boilers', 'Caldeiras do leste', 'Calderas del este', 'Chaudières de l’est', 'Ostkessel', '东锅炉'] }],
    ['B', [[6, 17, 7, 18], [6, 22, 7, 23], [32, 17, 33, 18], [32, 22, 33, 23]], { floor: 2.6, ceiling: 5, light: 0.5, machine: 'furnace' }],
    ['g', [3, 6, 10, 12], { ...iron, dye: 'yellow', name: ['Valve gallery', 'Galeria das válvulas', 'Galería de válvulas', 'Galerie des vannes', 'Ventilgalerie', '阀门廊'] }], ['j', [29, 6, 36, 12], { ...iron, wall: 'plaster', ground: 'boards', dye: 'magenta', name: ['Foreman’s office', 'Sala do mestre', 'Oficina del capataz', 'Bureau du chef', 'Werkführerbüro', '工头办公室'] }],
    ['m', [12, 6, 27, 20], { floor: 0, ceiling: 9, light: 0.45, wall: 'brick', ground: 'iron', dye: 'red', name: ['Great furnace', 'Grande fornalha', 'Gran horno', 'Grand foyer', 'Großer Ofen', '大熔炉'] }], ['M', [18, 11, 21, 14], { floor: 3.4, ceiling: 9, light: 0.6, machine: 'furnace' }], ['O', [[14, 8], [25, 8], [14, 17], [25, 17]], { floor: 3, ceiling: 9, light: 0.5, machine: 'furnace' }],
    ['x', [16, 3, 23, 4], { ...iron, ceiling: 4.4, wall: 'tile', ground: 'flags', dye: 'green' }], ['X', [18, 1, 21, 2], { exit: true, floor: 0, ceiling: 4.4, light: 0.9, wall: 'tile', ground: 'flags', dye: 'green' }],
    ['e', [3, 29, 8, 32], hidden], ['k', [31, 29, 36, 32], hidden], ['h', [3, 1, 8, 4], hidden],
  ],
  doors: [
    ['A', [19, 28, 20, 28], { door: 'plain' }], ['C', [11, 25], { door: 'plain' }], ['D', [28, 25], { door: 'plain' }], ['E', [6, 13, 7, 13], { door: 'plain' }], ['F', [32, 13, 33, 13], { door: 'plain' }],
    ['H', [19, 21, 20, 21], { door: 'comb', height: 3.4 }], ['I', [11, 9], { door: 'shut' }], ['J', [28, 9], { door: 'shut' }], ['K', [19, 5, 20, 5], { door: 'shut', height: 3.4 }],
    ['P', [5, 28], { door: 'plain', secret: true }], ['Q', [34, 28], { door: 'plain', secret: true }], ['R', [5, 5], { door: 'plain', secret: true }],
  ],
  marks: [[19, 31, '@'], [18, 30, 'W'], [21, 30, 'G'], [22, 29, 'p'], [17, 29, 't'], [21, 32, '1'], [5, 10, 'Y'], [4, 8, 'y'], [8, 11, 'y'], [34, 8, 'C'], [19, 8, 'F'], [16, 13, '4'], [23, 13, '4'], [19, 16, '7'], [19, 9, '7'], [13, 7, 'L'], [26, 7, 'p'], [13, 19, 'y'], [26, 19, 'y'], [13, 13, 'w'], [26, 13, 't'], [16, 19, 's'], [23, 19, 'u'], [4, 30, 'L'], [6, 31, 'y'], [7, 30, 'u'], [33, 30, 'L'], [35, 31, 'p'], [32, 31, 'w'], [4, 3, 'L'], [6, 2, 'p'], [7, 3, 'w']],
  strew: [['f', '441'], ['b', '747'], ['c', '858'], ['g', '11'], ['j', '66'], ['x', '3'],
    ['f', 'rrrrcnvvvVHtwslle'], ['b', 'rrrocvvvkNQhVVttwwssllllppye'], ['c', 'rrocdxxxbrnKvvHttwwssllllppue'], ['g', 'rrovvNtyllws'], ['j', 'orrcnHtwsllL'], ['x', 'l'], ['a', 'l']],
  events: [
    [{ enter: 'a' }, [['All the warmth in the mill starts here. Put out the great furnace and the looms stop.', 'Todo o calor da fábrica começa aqui. Apague a grande fornalha e os teares param.', 'Todo el calor de la fábrica empieza aquí. Apaga el gran horno y los telares se paran.', 'Toute la chaleur de l’usine part d’ici. Éteignez le grand foyer et les métiers s’arrêtent.', 'Alle Wärme der Fabrik kommt von hier. Lösch den großen Ofen, und die Webstühle stehen.', '全厂的热力都从这里来。熄灭大熔炉，织机就会停下。']]],
    [{ enter: 'm' }, [['The Foreman. Keep the furnace between us: no thread goes through iron.', 'O mestre. Mantenha a fornalha entre nós: nenhum fio atravessa ferro.', 'El capataz. Que el horno quede entre nosotros: ningún hilo atraviesa el hierro.', 'Le chef d’atelier. Gardons le foyer entre nous : aucun fil ne traverse le fer.', 'Der Werkführer. Der Ofen muss zwischen uns bleiben: Kein Faden geht durch Eisen.', '是工头。让熔炉挡在我们中间：线穿不过铁。']]],
    [{ half: 'foreman' }, [{ open: 'I' }, { open: 'J' }, { wake: 'g' }, { wake: 'j' }, ['It is coming apart at the seams. The side doors are open.', 'Está se desfazendo nas costuras. As portas laterais se abriram.', 'Se está descosiendo. Las puertas laterales se han abierto.', 'Il se découd. Les portes latérales sont ouvertes.', 'Er geht aus den Nähten. Die Seitentüren sind offen.', '它的线缝裂开了。两边的侧门开了。']]],
    [{ dead: 'foreman' }, [{ open: 'K' }, ['The fires go down. But the floor still shakes: somewhere above, one loom has not stopped.', 'O fogo baixa. Mas o chão ainda treme: em algum lugar lá em cima, um tear não parou.', 'El fuego se apaga. Pero el suelo aún tiembla: en algún lugar, arriba, un telar no se ha parado.', 'Le feu baisse. Mais le sol tremble encore : quelque part là-haut, un métier ne s’est pas arrêté.', 'Das Feuer geht aus. Aber der Boden bebt noch: Irgendwo oben läuft ein Webstuhl weiter.', '火熄了。可地板还在震：楼上某处，还有一台织机没停。']]],
  ],
};
