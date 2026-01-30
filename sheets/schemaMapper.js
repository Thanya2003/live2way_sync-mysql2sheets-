function mapRow(headers, row) {
  const obj = {};
  headers.forEach((h, i) => {
    obj[h] = row[i] ?? null;
  });
  return obj;
}

function mapToSheet(headers, data) {
  return headers.map(h => data[h] ?? '');
}

module.exports = {
  mapRow,
  mapToSheet
};
