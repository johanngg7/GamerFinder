# Use the official Node.js image as the base image
FROM node:22-alpine

# Work inside /app
WORKDIR /app

#Copy the package.json and package-lock.json
COPY package.json package-lock.json ./

# Install dependencies
RUN npm ci

# Copy the rest of the application code
COPY . .

# Document that the app listens on 3000
EXPOSE 3000

# The command that runs when the container starts
CMD ["npm", "run", "dev"]
