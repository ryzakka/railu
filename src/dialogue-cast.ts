type Localized = readonly [id: string, en: string];
type Category = 'operations' | 'services' | 'passengers';
type Pose = { key: string; label: Localized; url: string; facesLeft?: boolean };
type PoseDescription = readonly [key: string, id: string, en: string, facesLeft?: boolean];

type DialogueCharacter = {
  key: string;
  name: Localized;
  role: Localized;
  url: string;
  category: Category;
  group: string;
  advice: Localized;
  poses: Pose[];
};

function character(
  key: string,
  name: Localized,
  role: Localized,
  category: Category,
  group: string,
  advice: Localized,
  variations: readonly PoseDescription[],
): DialogueCharacter {
  const url = `./assets/Rail_U_Dialogue/${key}.png`;
  const poses: Pose[] = [{ key: 'default', label: ['Potret awal', 'Original portrait'], url }];
  for (const [pose, id, en, facesLeft] of variations) {
    poses.push({ key: pose, label: [id, en], url: `./assets/Rail_U_Dialogue/poses/${key}_${pose}.png`, facesLeft });
  }
  return { key, name, role, category, group, advice, url, poses };
}

export const dialogueCast = {
  ratri: character('ratri', ['Bu Ratri', 'Ratri'], ['Kepala stasiun', 'Station chief'], 'operations', 'staff', [
    'Mulailah dengan satu layanan pengumpan. Setelah jadwalnya lancar, kita bisa menambah kontrak kedua.',
    'Start with one feeder service. Once the timetable is running smoothly, we can add a second contract.',
  ], [
    ['smile', 'Senyum lebar, ke kanan', 'Broad smile, facing right'],
    ['worried', 'Cemas, menghadap depan', 'Worried, front view'],
    ['serious', 'Siaga, menoleh ke kiri', 'Attentive, facing left', true],
    ['thoughtful', 'Merenung, profil kanan', 'Thoughtful, right profile'],
  ]),
  bayu: character('bayu', ['Bayu', 'Bayu'], ['Petugas peron', 'Platform officer'], 'operations', 'operations', [
    'Sisakan jalur yang lapang menuju peron. Saat dua kereta datang berdekatan, penumpang perlu ruang untuk bergerak.',
    'Keep the route to the platforms clear. When two trains arrive close together, passengers need room to move.',
  ], [
    ['focused', 'Fokus, menoleh ke kiri', 'Focused, facing left', true],
  ]),
  sari: character('sari', ['Sari', 'Sari'], ['Pengatur perjalanan', 'Dispatcher'], 'operations', 'operations', [
    'Sebelum menerbitkan jadwal, periksa apakah jalur sudah kosong ketika kereta berikutnya tiba.',
    'Before publishing a timetable, check that the track will be clear when the next train arrives.',
  ], [
    ['smile', 'Tersenyum, menghadap depan', 'Smiling, front view'],
  ]),
  damar: character('damar', ['Damar', 'Damar'], ['Mekanik', 'Mechanic'], 'operations', 'railway', [
    'Bawa rangkaian ke depo sebelum mengubah susunannya. Saya tidak bisa melepas gerbong saat kereta masih bertugas.',
    'Bring the consist into the depot before changing it. I can’t detach carriages while the train is in service.',
  ], [
    ['surprised', 'Terkejut', 'Surprised'],
  ]),
  lestari: character('lestari', ['Lestari', 'Lestari'], ['Masinis', 'Train driver'], 'operations', 'railway', [
    'Sebelum berangkat, cocokkan panjang rangkaian dengan peron tujuan. Saya juga perlu ditugaskan ke kereta itu.',
    'Before departure, match the consist length to the destination platform. I also need to be assigned to that train.',
  ], [
    ['worried', 'Cemas, menoleh ke kiri', 'Worried, facing left', true],
  ]),
  nisa: character('nisa', ['Nisa', 'Nisa'], ['Petugas loket', 'Ticket clerk'], 'services', 'services', [
    'Kalau antrean tiket panjang, periksa jadwal jaga. Loket tambahan perlu petugas yang sudah tiba di tempat.',
    'If the ticket line is long, check the roster. An extra counter needs a clerk who has reached the counter.',
  ], [
    ['worried', 'Khawatir, menghadap depan', 'Concerned, front view'],
  ]),
  joko: character('joko', ['Joko', 'Joko'], ['Porter', 'Porter'], 'services', 'services', [
    'Saya bisa membawa stok dari gudang ke toko. Pastikan jalurnya bisa dilewati dan saya punya waktu di sela tugas.',
    'I can carry stock from the warehouse to the shops. Keep the route clear and leave time between my other jobs.',
  ], [
    ['delighted', 'Gembira, menoleh ke kiri', 'Delighted, facing left', true],
  ]),
  intan: character('intan', ['Intan', 'Intan'], ['Barista kafe', 'Café barista'], 'services', 'retail', [
    'Pesan bahan sebelum rak kosong. Setelah bahan sampai, kopi dan teh masih perlu waktu untuk disiapkan.',
    'Order ingredients before the shelves empty. After delivery, coffee and tea still take time to prepare.',
  ], [
    ['thoughtful', 'Berpikir, menoleh ke kiri', 'Thoughtful, facing left', true],
  ]),
  wira: character('wira', ['Pak Wira', 'Wira'], ['Kondektur senior', 'Senior conductor'], 'services', 'railway', [
    'Sisakan waktu berhenti yang cukup agar semua penumpang bisa turun dan naik sebelum peluit keberangkatan.',
    'Allow enough dwell time for everyone to get off and board before the departure whistle.',
  ], [
    ['amused', 'Terhibur', 'Amused'],
  ]),
  ayu: character('ayu', ['Ayu', 'Ayu'], ['Mahasiswi', 'University student'], 'passengers', 'students', [
    'Saya sering naik kereta sepulang kuliah. Pilihan kelas ekonomi membantu saya tetap bisa bepergian.',
    'I often take the train after class. An economy ticket helps me keep travelling on a student budget.',
  ], [
    ['puzzled', 'Bingung, menoleh ke kiri', 'Puzzled, facing left', true],
  ]),
  sri: character('sri', ['Bu Sri', 'Sri'], ['Penumpang lansia', 'Older traveller'], 'passengers', 'family', [
    'Saya senang kalau ada bangku dekat jalur ke peron. Saya bisa beristirahat sambil menunggu kereta.',
    'I appreciate a bench near the route to the platform. It lets me rest while I wait for my train.',
  ], [
    ['calm', 'Tenang, menghadap depan', 'Calm, front view'],
  ]),
  arman: character('arman', ['Arman', 'Arman'], ['Komuter', 'Commuter'], 'passengers', 'commuters', [
    'Saya mengejar kereta yang sama setiap pagi. Jadwal yang teratur sangat membantu saat jam sibuk.',
    'I catch the same train every morning. A regular timetable makes a difference during rush hour.',
  ], [
    ['smile', 'Tersenyum, menoleh ke kiri', 'Smiling, facing left', true],
  ]),
  maya: character('maya', ['Maya', 'Maya'], ['Wisatawan', 'Tourist'], 'passengers', 'tourists', [
    'Saya datang untuk festival. Papan petunjuk yang jelas membantu pendatang seperti saya menemukan peron.',
    'I’m here for the festival. Clear signs help first-time visitors like me find the platform.',
  ], [
    ['surprised', 'Terkejut, menghadap depan', 'Surprised, front view'],
  ]),
};
