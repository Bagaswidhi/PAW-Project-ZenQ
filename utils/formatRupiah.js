const formatRupiah = (amount) => {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return 'Rp0';
  return 'Rp' + numeric.toLocaleString('id-ID');
};

module.exports = formatRupiah;