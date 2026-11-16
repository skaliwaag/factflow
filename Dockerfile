# Runs FactFlow's checks in a clean container, the same way on any machine:
#   docker build -t factflow .
#   docker run --rm factflow
FROM node:22-alpine
WORKDIR /app
COPY . .
CMD ["npm", "run", "ci"]
