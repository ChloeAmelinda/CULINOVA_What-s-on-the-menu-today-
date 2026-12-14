# Stage 1: Build JAR with Maven Wrapper
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B dependency:go-offline
COPY src src
RUN ./mvnw -B package -DskipTests

# Stage 2: Lightweight Runtime JRE
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S culinova && adduser -S culinova -G culinova
COPY --from=build /app/target/*.jar app.jar
RUN mkdir -p /app/uploads && chown -R culinova:culinova /app
USER culinova
EXPOSE 8090
ENTRYPOINT ["java", "-jar", "app.jar"]

