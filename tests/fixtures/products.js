// Data contoh produk untuk pengujian (bukan data database asli).
const products = [
  {
    id: 1,
    nama: 'Lenovo IdeaPad Slim 3',
    kategori: 'Laptop Kuliah',
    prosesor: 'Intel Core i3',
    ram: '8GB',
    storage: '512GB SSD',
    harga: '7299000.00',
    rating: '4.8',
    terjual: 120,
    stok: 15,
    deskripsi: 'Baterai tahan 8 jam & keyboard nyaman untuk ngetik lama.'
  },
  {
    id: 2,
    nama: 'ASUS Vivobook Go 14',
    kategori: 'Laptop Kuliah',
    prosesor: 'AMD Ryzen 3',
    ram: '8GB',
    storage: '512GB SSD',
    harga: '6899000.00',
    rating: '4.7',
    terjual: 85,
    stok: 10,
    deskripsi: 'Laptop ringan (1.3 kg), enak dibawa ke kampus.'
  },
  {
    id: 4,
    nama: 'HP Laptop 14',
    kategori: 'Laptop Editing',
    prosesor: 'AMD Ryzen 5',
    ram: '16GB',
    storage: '512GB SSD',
    harga: '8099000.00',
    rating: '4.9',
    terjual: 60,
    stok: 5,
    deskripsi: 'Performa tinggi untuk multitasking dan editing video ringan.'
  }
];

const newProduct = {
  nama: 'Acer Nitro V15',
  kategori: 'Laptop Gaming',
  prosesor: 'Intel Core i5',
  ram: '16GB',
  storage: '512GB SSD',
  harga: 12999000,
  stok: 7
};

module.exports = { products, newProduct };
