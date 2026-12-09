-- Начальные данные: ваши списки и записи на момент выгрузки
INSERT OR IGNORE INTO docs (coll, id, data, updated) VALUES ('lists', 'interesnye', '{"color": "blue", "createdAt": 1796816700002, "icon": "star", "name": "Интересные места", "order": 5}', 0);
INSERT OR IGNORE INTO docs (coll, id, data, updated) VALUES ('lists', 'nuzhnoe', '{"color": "teal", "createdAt": 1796816700003, "icon": "home", "name": "Купить нужное", "order": 2}', 0);
INSERT OR IGNORE INTO docs (coll, id, data, updated) VALUES ('lists', 'oplatit', '{"color": "red", "createdAt": 1796817900000, "dates": true, "icon": "card", "name": "Оплатить", "order": 1}', 0);
INSERT OR IGNORE INTO docs (coll, id, data, updated) VALUES ('lists', 'pokushat', '{"color": "orange", "createdAt": 1796816700001, "icon": "food", "name": "Места покушать", "order": 4}', 0);
INSERT OR IGNORE INTO docs (coll, id, data, updated) VALUES ('lists', 'produkty', '{"color": "green", "createdAt": 1796816700000, "icon": "cart", "name": "Купить продукты", "order": 3}', 0);
INSERT OR IGNORE INTO docs (coll, id, data, updated) VALUES ('lists', 'wish-muzh', '{"color": "purple", "createdAt": 1796816700005, "icon": "gift", "name": "Вишлист мужа", "order": 7}', 0);
INSERT OR IGNORE INTO docs (coll, id, data, updated) VALUES ('lists', 'wish-zhena', '{"color": "pink", "createdAt": 1796816700004, "icon": "gift", "name": "Вишлист жены", "order": 6}', 0);
INSERT OR IGNORE INTO docs (coll, id, data, updated) VALUES ('items', 'vv1f9gibw8ohx52903h8', '{"by": "husband", "createdAt": 1796817418492, "done": false, "listId": "interesnye", "text": "https://spb.alpacafamily.com/"}', 0);
