async function nextId(client, key, prefix) {
  const counter = await client.counter.upsert({
    where: { key },
    update: { value: { increment: 1 } },
    create: { key, value: 1 },
  });
  return `${prefix}${String(counter.value).padStart(3, "0")}`;
}

module.exports = { nextId };
