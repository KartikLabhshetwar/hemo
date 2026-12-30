const http = require("http");
const block = Buffer.alloc(65536, "a");
const small = Buffer.alloc(1024, "a");
http.createServer((request, response) => {
  if (request.url !== "/big") {
    response.setHeader("Content-Length", small.length);
    return response.end(small);
  }
  let left = 1 << 30;
  response.setHeader("Content-Length", left);
  const pump = () => {
    while (left > 0) {
      left -= block.length;
      if (!response.write(block)) return response.once("drain", pump);
    }
    response.end();
  };
  pump();
}).listen(Number(process.argv[2]), "127.0.0.1");
