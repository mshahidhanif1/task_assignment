import swaggerAutogen from "swagger-autogen";

await swaggerAutogen()("./swagger.json", ["./index.js"], {
  info: { title: "My API" },
  host: "localhost:3000",
});