import app from './app.js';

const port = Number.parseInt(process.env.PORT ?? '3000', 10);

app.listen(port, '0.0.0.0', () => {
  console.log(`CI/CD with Github Actions running at http://localhost:${port}`);
});