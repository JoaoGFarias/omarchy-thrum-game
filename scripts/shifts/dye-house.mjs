// Shift 4. The one idea: pools of scalding dye bar the way, and valves let them out.
const vat = { floor: -0.5, ceiling: 6, light: 0.5, wall: 'tile', ground: 'flags', harm: 20 }, hall = { floor: 0, ceiling: 6, light: 0.42, wall: 'tile', ground: 'flags' }, side = { floor: 0, ceiling: 3.8, light: 0.42, wall: 'brick', ground: 'flags' }, hidden = { floor: 0, ceiling: 3, light: 0.5, wall: 'plaster', ground: 'boards', dye: 'yellow', secret: true };
export default {
  id: 'dye-house', name: ['Dye House', 'Tinturaria', 'Tintorería', 'Teinturerie', 'Färberei', '染坊'], size: [42, 32], seed: 44,
  rooms: [
    ['a', [2, 13, 7, 18], { ...side, dye: 'green' }],
    ['h', [9, 7, 13, 24], { ...hall, dye: 'red', name: ['Red vats', 'Tinas vermelhas', 'Tinas rojas', 'Cuves rouges', 'Rote Bottiche', '红染缸'] }], ['p', [[14, 7, 15, 24], [16, 10, 16, 12], [16, 18, 16, 21]], { ...vat, dye: 'red' }],
    ['m', [17, 7, 22, 24], { ...hall, dye: 'magenta', name: ['Middle walk', 'Passarela central', 'Pasarela central', 'Allée centrale', 'Mittelgang', '中间走道'] }], ['q', [[24, 7, 25, 24], [23, 8, 23, 10], [23, 15, 23, 17]], { ...vat, dye: 'blue' }],
    ['k', [26, 7, 30, 24], { ...hall, dye: 'blue', name: ['Blue vats', 'Tinas azuis', 'Tinas azules', 'Cuves bleues', 'Blaue Bottiche', '蓝染缸'] }],
    ['w', [5, 26, 12, 30], { ...side, dye: 'orange', name: ['Red valve room', 'Sala da válvula vermelha', 'Sala de la válvula roja', 'Salle de la vanne rouge', 'Rotes Ventil', '红阀室'] }], ['v', [2, 26, 4, 30], { ...side, dye: 'red', light: 0.6 }],
    ['s', [14, 26, 21, 30], { ...side, dye: 'green', name: ['Rinsing room', 'Sala de enxágue', 'Sala de enjuague', 'Salle de rinçage', 'Spülraum', '漂洗间'] }],
    ['n', [12, 1, 21, 5], { ...side, dye: 'cyan', name: ['Blue valve room', 'Sala da válvula azul', 'Sala de la válvula azul', 'Salle de la vanne bleue', 'Blaues Ventil', '蓝阀室'] }], ['u', [9, 1, 11, 5], { ...side, dye: 'blue', light: 0.6 }],
    ['o', [23, 1, 30, 5], { ...side, wall: 'plaster', ground: 'boards', dye: 'yellow', name: ['Colour office', 'Escritório das cores', 'Oficina de colores', 'Bureau des couleurs', 'Farbkontor', '配色室'] }],
    ['t', [23, 26, 37, 30], { ...side, dye: 'magenta', beams: true, name: ['Drying room', 'Sala de secagem', 'Secadero', 'Séchoir', 'Trockenraum', '晾布间'] }],
    ['x', [32, 13, 36, 18], { floor: 0, ceiling: 4.4, light: 0.45, wall: 'tile', ground: 'flags', dye: 'green' }], ['X', [37, 14, 39, 17], { exit: true, floor: 0, ceiling: 4.4, light: 0.9, wall: 'tile', ground: 'flags', dye: 'green' }],
    ['e', [2, 7, 7, 11], hidden], ['f', [32, 6, 37, 11], hidden], ['g', [32, 20, 37, 24], hidden],
  ],
  doors: [
    ['A', [8, 15, 8, 16], { door: 'plain' }], ['B', [10, 25, 11, 25], { door: 'plain' }], ['C', [13, 28], { door: 'shut' }], ['D', [19, 25, 20, 25], { door: 'plain' }], ['E', [19, 6, 20, 6], { door: 'plain' }], ['F', [28, 6], { door: 'plain' }], ['G', [22, 3], { door: 'shut' }], ['I', [28, 25, 29, 25], { door: 'plain' }], ['J', [22, 28], { door: 'shut' }],
    ['H', [31, 15, 31, 16], { door: 'comb', height: 3.2 }], ['P', [5, 12], { door: 'plain', secret: true }], ['Q', [31, 9], { door: 'plain', secret: true }], ['R', [34, 25], { door: 'plain', secret: true }],
  ],
  marks: [[3, 15, '@'], [6, 14, 'W'], [6, 17, 't'], [3, 13, 'G'], [3, 18, 'p'], [5, 16, '1'], [3, 28, '7'], [10, 3, '8'], [25, 3, 'C'], [34, 15, '3'], [4, 9, 'L'], [3, 8, 's'], [6, 9, 'w'], [34, 8, 'p'], [36, 9, 'u'], [35, 7, 'L'], [34, 22, 'w'], [36, 22, 'L'], [33, 21, 's'], [16, 28, 'U'], [27, 2, 'k']],
  strew: [['h', '777'], ['p', '77'], ['m', '6262'], ['q', '88'], ['k', '585'], ['w', '4'], ['s', '31'], ['n', '51'], ['o', '11'], ['t', '6161'],
    ['h', 'rrrvvvVntswlli'], ['w', 'rcrnvvhtwsll'], ['s', 'rrvvNtwull'], ['m', 'orrcbKnnHvvVttwwsslllpL'], ['n', 'rrcnnDtwsllu'], ['k', 'orbcNKnnhQttwwsslllpu'], ['o', 'rrtwl'], ['t', 'xxxxdbrnvvvtwsllLe'], ['x', 'tl'], ['a', 'l']],
  events: [
    [{ enter: 'h' }, [['The vats have boiled over. That dye would take the skin off me. There is a red valve to the south.', 'As tinas transbordaram. Essa tinta me arrancaria a pele. Há uma válvula vermelha ao sul.', 'Las tinas se han desbordado. Ese tinte me arrancaría la piel. Hay una válvula roja al sur.', 'Les cuves ont débordé. Cette teinture m’arracherait la peau. Il y a une vanne rouge au sud.', 'Die Bottiche sind übergekocht. Diese Farbe würde mir die Haut abziehen. Im Süden gibt es ein rotes Ventil.', '染缸溢出来了。这染料能烫掉我一层皮。南边有个红色阀门。']]],
    [{ enter: 'v' }, [{ drain: 'p' }, { open: 'C' }, ['Righty tighty, lefty loosey. Down it goes.', 'Uma volta na roda, e a tinta desce.', 'Una vuelta a la rueda, y el tinte baja.', 'Un tour de volant, et la teinture descend.', 'Eine Drehung am Rad, und die Farbe läuft ab.', '把阀轮一转，染料就退下去了。']]],
    [{ enter: 'm' }, [['One down. The blue one is let out from the north.', 'Uma já foi. A azul se esvazia pelo norte.', 'Una menos. La azul se vacía desde el norte.', 'Une de moins. La bleue se vide par le nord.', 'Eins ist leer. Das blaue lässt man von Norden ab.', '放掉一池了。蓝色那池要从北边放。']]],
    [{ enter: 'u' }, [{ drain: 'q' }, ['And the blue. The way across is clear.', 'E a azul. A passagem está livre.', 'Y la azul. El paso está libre.', 'Et la bleue. Le passage est libre.', 'Und das blaue. Der Weg hinüber ist frei.', '蓝池也放掉了。可以过去了。']]],
    [{ take: 'comb' }, [{ open: 'G' }, { open: 'J' }, { wake: 't' }, ['The comb card, and an order book. Forty yards of skin tone. The customer’s name is mine.', 'O cartão do pente, e um livro de pedidos. Trinta e seis metros em tom de pele. O nome do cliente é o meu.', 'La tarjeta del peine, y un libro de pedidos. Treinta y seis metros en tono piel. El nombre del cliente es el mío.', 'La carte du peigne, et un carnet de commandes. Trente-six mètres, couleur chair. Le nom du client est le mien.', 'Die Kammkarte und ein Auftragsbuch. Sechsunddreißig Meter Hautton. Der Name des Kunden ist meiner.', '梳子卡，还有一本订单簿。三十六米肤色布。顾客的名字是我的。']]],
  ],
};
