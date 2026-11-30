// Docker Hands-On Practice: Create, Execute, Workflow
// Workflow at a glance
// Write app → Write Dockerfile → docker build → docker run → test → docker push → deploy


// Step 0: Check Docker is installed
// bash

// docker --version
// docker compose version
// docker run hello-world      # test that everything works


// Step 1: Create a small Node.js app
// bash

// mkdir docker-practice && cd docker-practice
// npm init -y
// npm install express

// server.js

// js
// const express = require('express');
// const app = express();
// const PORT = process.env.PORT || 3000;

// app.get('/', (req, res) => res.send('Hello from Docker!'));
// app.get('/health', (req, res) => res.json({ status: 'ok' }));

// app.listen(PORT, () => console.log(`Server running on ${PORT}`));

// Test it locally first:

// bash

// node server.js

// # open http://localhost:3000


// Step 2: Create .dockerignore
// node_modules
// .git
// .env
// npm-debug.log


// Step 3: Create Dockerfile

// dockerfile


// FROM node:20-alpine
// WORKDIR /app
// COPY package*.json ./
// RUN npm ci --omit=dev
// COPY . .
// EXPOSE 3000
// USER node
// CMD ["node", "server.js"]


// Step 4: Build the image

// bash

// docker build -t docker-practice:1.0 .
// docker images                      # verify the image exists

// What happens during build:

// Docker reads the Dockerfile top to bottom
// Each instruction creates a cached layer
// The final result is an image tagged docker-practice:1.0


// Step 5: Run the container

// bash

// docker run -d -p 3000:3000 --name myapp docker-practice:1.0
// -d: run in the background
// -p 3000:3000: host port : container port
// --name myapp: a name for the container

// Open http://localhost:3000 and you should see Hello from Docker!

// What happens on run:

// Docker creates a container from the image
// Sets up an isolated filesystem and network
// Executes the CMD (node server.js)


// Step 6: Inspect and debug

// bash

// docker ps                          # running containers
// docker ps -a                       # including stopped ones
// docker logs myapp                  # view logs
// docker logs -f myapp               # follow logs live
// docker exec -it myapp sh           # shell inside the container
// docker inspect myapp               # full details (JSON)
// docker stats                       # live CPU/memory usage
// docker top myapp                   # processes inside

// Inside the shell, try:

// bash
// ls
// pwd
// env
// exit


// Step 7: Stop, start, remove

// bash

// docker stop myapp
// docker start myapp
// docker restart myapp
// docker rm myapp                    # remove (must be stopped)
// docker rm -f myapp                 # force remove while running


// Step 8: Environment variables

// bash

// docker run -d -p 4000:4000 -e PORT=4000 --name app2 docker-practice:1.0

// Or from a file:

// bash
// docker run -d -p 3000:3000 --env-file .env --name myapp docker-practice:1.0


// Step 9: Volumes practice

// bash

// docker volume create mydata
// docker run -d --name db -v mydata:/data alpine sleep 3600
// docker exec db sh -c "echo 'hello' > /data/test.txt"
// docker rm -f db                                  # delete container
// docker run --rm -v mydata:/data alpine cat /data/test.txt   # data still there!

// --rm auto-deletes the container when it exits.



// Step 10: Push to Docker Hub (registry)
// bash
// docker login
// docker tag docker-practice:1.0 YOUR_USERNAME/docker-practice:1.0
// docker push YOUR_USERNAME/docker-practice:1.0

// On any other machine:

// bash
// docker pull YOUR_USERNAME/docker-practice:1.0
// docker run -d -p 3000:3000 YOUR_USERNAME/docker-practice:1.0


// Step 11: Docker Compose (multi-container)

// docker-compose.yml

// yaml
// services:
//   api:
//     build: .
//     ports:
//       - "3000:3000"
//     environment:
//       - PORT=3000
//     depends_on:
//       - mongo
//   mongo:
//     image: mongo:7
//     volumes:
//       - mongodata:/data/db
// volumes:
//   mongodata:


// bash


// docker compose up -d --build
// docker compose ps
// docker compose logs -f api
// docker compose exec api sh
// docker compose down            # stop and remove containers
// docker compose down -v         # also remove volumes



// Step 12: Cleanup
// bash
// docker container prune         # remove stopped containers
// docker image prune             # remove dangling images
// docker volume prune            # remove unused volumes
// docker system prune -a         # remove everything unused (careful!)
// Quick cheat sheet
// Task	Command
// Build image	docker build -t name:tag .
// Run container	docker run -d -p 3000:3000 --name x name:tag
// List running	docker ps
// Logs	docker logs -f x
// Shell inside	docker exec -it x sh
// Stop / remove	docker stop x / docker rm x
// Push	docker push user/name:tag
// Compose up/down	docker compose up -d / down
// Common errors
// Port already in use: use another host port, e.g. -p 3001:3000
// Cannot connect to the Docker daemon: start Docker Desktop or the service (sudo systemctl start docker)
// Container exits immediately: check docker logs myapp
// Changes not showing: rebuild with docker build (the image is immutable)

// Practice order: do Steps 1 to 7 first, then 9, then 10, then 11. Want me to give you a few challenge tasks (without solutions) to test yourself after this?