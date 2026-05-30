FROM node:22-alpine

WORKDIR /app

# Install backend deps
COPY package.json package-lock.json* ./
RUN npm install

# Build backend
COPY tsconfig.json ./
COPY src/ src/
RUN npm run build

# Build dashboard
COPY dashboard/package.json dashboard/package-lock.json* dashboard/
RUN cd dashboard && npm install
COPY dashboard/ dashboard/
RUN cd dashboard && npx vite build

# Copy overlay
COPY overlay/ overlay/

# Create runtime directories
RUN mkdir -p data media

EXPOSE 3000

CMD ["node", "dist/server.js"]
