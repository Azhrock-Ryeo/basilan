/* Points on the Basilan map, shared by the terrain (index.html) and the place card (main.js).
   Positions are from OpenStreetMap unless `approx` is set. */
(function () {
  'use strict';
  var LGU = 'https://basilan.gov.ph/municipalities/';
  function lgu(id, name, sub, lat, lon, text, cls) {
    return { id: id, kind: 'lgu', name: name, sub: sub, lat: lat, lon: lon, text: text, cls: cls || '', href: LGU + id };
  }
  function mark(id, name, sub, lat, lon, icon, text, more) {
    var p = { id: 'poi-' + id, kind: 'poi', name: name, sub: sub, lat: lat, lon: lon, icon: icon, text: text, cls: '', lean: 0, nudge: [0, 0] };
    // view: camera direction in radians, where a hill blocks the usual one
    // nudge: moves the enlarged model aside (in model sizes) where two real places nearly touch
    for (var k in more || {}) p[k] = more[k];
    return p;
  }
  window.BASILAN_PLACES = [
    lgu('lamitan-city', 'Lamitan City', 'Component city, provincial capital', 6.6600, 122.1405, 'The capital of Basilan, in the northeast of the island.', 'wp--capital'),
    lgu('akbar', 'Akbar', 'Municipality', 6.6653, 122.1954, 'On the northeast coast, east of Lamitan City.'),
    lgu('al-barka', 'Al-Barka', 'Municipality', 6.4911, 122.1419, 'In the southeast of the island.'),
    lgu('hadji-mohammad-ajul', 'Hadji Mohammad Ajul', 'Municipality', 6.6428, 122.2732, 'At the northeastern end of the island. Sibago Island, offshore, is also part of the municipality.'),
    lgu('hadji-muhtamad', 'Hadji Muhtamad', 'Island municipality', 6.5662, 121.6976, 'An island municipality west of the main island, including Pilas and Baluk-Baluk. The marker is on Baluk-Baluk.'),
    lgu('lantawan', 'Lantawan', 'Municipality', 6.6387, 121.8403, 'On the west coast, facing the Pilas Islands.'),
    lgu('maluso', 'Maluso', 'Municipality', 6.5462, 121.8706, 'On the southwest coast.'),
    lgu('sumisip', 'Sumisip', 'Municipality', 6.4193, 122.0341, 'On the south coast.'),
    lgu('tabuan-lasa', 'Tabuan-Lasa', 'Island municipality', 6.3192, 121.9291, 'An island municipality off the south coast.'),
    lgu('tipo-tipo', 'Tipo-Tipo', 'Municipality', 6.5003, 122.1206, 'Inland, in the southeast of the island.'),
    lgu('tuburan', 'Tuburan', 'Municipality', 6.6102, 122.1846, 'On the eastern side of the island, south of Akbar.'),
    lgu('ungkaya-pukan', 'Ungkaya Pukan', 'Municipality', 6.4951, 122.1056, 'Inland, southeast of Basilan Peak.'),
    lgu('isabela-city', 'Isabela City', 'Component city, Region IX', 6.7054, 121.9711, 'On the north coast, across the channel from Malamawi Island. It belongs to Region IX (Zamboanga Peninsula) and is not under the Provincial Government.', 'wp--off'),

    mark('capitol', 'Basilan People’s Capitol', 'Sta. Clara, Lamitan City', 6.6772, 122.0620, 'capitol', 'The seat of the Provincial Government, at the Basilan Government Center.', { approx: true, link: '#capitol', linkText: 'Go to the Capitol section' }),
    mark('peak', 'Basilan Peak', 'Highest point on the island', 6.5493, 122.0725, 'peak', 'Also called Puno Mahaji or Punu Ulayan. Published heights range from 971 to 1,011 metres.'),
    mark('bulingan', 'Bulingan Falls', 'Lamitan City', 6.5890, 122.1041, 'falls', 'A wide, multi-tiered waterfall with clear pools, a favourite for picnics and swimming.', { view: 1.15, link: '#visit', linkText: 'Go to Visit Basilan' }),
    mark('calvario', 'Calvario Peak', 'Near Barangay Calvario', 6.6390, 121.9885, 'chapel', 'A forested mountain area with cool air and views over the coast. The Chapel of Peace stands here.', { approx: true, link: '#visit', linkText: 'Go to Visit Basilan' }),
    mark('kalun', 'Datu Kalun Shrine', 'Lamitan City', 6.6592, 122.1398, 'shrine', 'A park honouring Datu Kalun, the Yakan leader remembered in the history of Lamitan.', { approx: true, lean: -20, nudge: [-1.6, 1.4], link: '#visit', linkText: 'Go to Visit Basilan' }),
    mark('cathedral', 'Santa Isabel Cathedral', 'Isabela City', 6.7057, 121.9709, 'church', 'The Catholic cathedral of Isabela City, on Rizal Avenue near the port.', { lean: -22, nudge: [-1.8, 1.6] }),
    mark('mosque', 'Kaumpurnah Mosque', 'Isabela City', 6.7097, 121.9738, 'mosque', 'Often described as the oldest mosque on Basilan Island.', { lean: 16, nudge: [2, -0.4] }),
    mark('malamawi', 'Malamawi White Beach', 'Malamawi Island, Isabela City', 6.7459, 121.9652, 'beach', 'A white-sand beach on the north side of Malamawi Island, a short boat ride from the Isabela City port.'),
    mark('lighthouse', 'Kulay Bato Lighthouse', 'Lower Bato-bato, Lamitan City', 6.6715, 122.1600, 'lighthouse', 'A lighthouse on the Lamitan coast, looking out over the Basilan Strait.', { lean: 16 }),
    mark('islands', 'Islands and beaches', 'Island municipalities', 6.3000, 121.9750, 'islands', 'Hadji Muhtamad, Tabuan-Lasa and the smaller islands offer quiet beaches, reefs and seaweed-farming villages.', { link: '#visit', linkText: 'Go to Visit Basilan' })
  ];
  var I = {
    capitol: 'M3 9 12 4l9 5v2H3zM5 12h2v6H5zm4 0h2v6H9zm4 0h2v6h-2zm4 0h2v6h-2zM3 19h18v2H3z',
    peak: 'M2 20 9.5 7l3.2 5.4L15 9l7 11zM9 2h1v4H9zm1 0 5 1.6L10 5z',
    falls: 'M4 3h16v3H4zM6 7h2v10H6zm4 0h1.6v12H10zm3.4 0H15v10h-1.600zM17 7h1.600v11H17zM3 19.500h18V21H3z',
    chapel: 'M11.200 2h1.600v2H15v1.600h-2.200V8h-1.600V5.600H9V4h2.200zM12 8l8 6v7h-6v-5h-4v5H4v-7z',
    shrine: 'M12 2a2.300 2.300 0 1 1 0 4.600A2.300 2.300 0 0 1 12 2zM9.500 7.500h5l-.8 6.500h-3.400zM8 15h8v2.500H8zm-3 3.500h14V21H5z',
    church: 'M6.300 2h1.400v2H9v1.300H7.700V7L10 10v2l2-1.500 9 5.500v5h-6v-3h-3v3H4V10l2.300-3V5.300H5V4h1.300z',
    mosque: 'M12 4c3 2 5 4 5 7H7c0-3 2-5 5-7zM3 8l1-3 1 3v13H3zm16 0 1-3 1 3v13h-2zM6.500 12h11v9H14v-4a2 2 0 0 0-4 0v4H6.500z',
    beach: 'M11 9C9 6 5 6 3 9c3-1 5-.5 7 1-3 0-5 2-5 5 2-3 4-4 6-4-.2 3-.8 6-2 8h2.500c1-3 1.300-5 1.200-8 2 .5 3.300 2 4.300 4 .5-3-1-5-3.500-5.500C16 8 18 8.500 20 11c0-4-4-6-8-3-.3-2 .5-3.500 2-4.500-2 0-3.500 2-3 5.500zM3 20h18v1.500H3z',
    lighthouse: 'M9.500 6h5V3.500L12 2 9.500 3.500zM8.500 7h7v1.500h-7zM9.500 9.500h5l.5 4H9zm-.8 5.500h6.600l.7 5.500H8zM6 21h12v1.200H6zM16 3.500l5-1.500v5l-5-1.500zM8 3.500 3 2v5l5-1.500z',
    islands: 'M12.500 3v11H20C19 9 16.500 5 12.500 3zM11.300 5v9H5c1-4 3.500-7 6.300-9zM2.500 15.500h19L19 19.500H5.500zM2 21h20v1H2z'
  };
  window.BASILAN_ICON = function (name) {
    return '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="' + (I[name] || '') + '"/></svg>';
  };
})();
