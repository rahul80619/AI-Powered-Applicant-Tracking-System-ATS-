# Build Stage
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# Production Stage
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --only=production
COPY --from=builder /app/dist ./dist
# Create uploads and data directories inside the container
RUN mkdir -p uploads data

EXPOSE 5001
ENV PORT=5001
ENV NODE_ENV=production

CMD ["npm", "start"]
