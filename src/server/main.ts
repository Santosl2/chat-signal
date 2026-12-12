import { createChatServer } from './server.ts';

const port = Number(process.env['PORT'] ?? 3000);

// Apenas local: ainda não há autenticação nem criptografia.
createChatServer().http.listen(port, '127.0.0.1', () => {
  console.log(`Alice: http://localhost:${port}/?user=alice&peer=bob`);
  console.log(`Bob:   http://localhost:${port}/?user=bob&peer=alice`);
});
