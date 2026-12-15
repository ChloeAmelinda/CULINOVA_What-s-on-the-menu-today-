# ============================================================================
# Stage 1: Build Spring Boot JAR với Maven Wrapper & Eclipse Temurin JDK 21 Alpine
# ============================================================================
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app

# Tận dụng Docker layer cache cho Maven dependencies
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw -B dependency:go-offline

# Copy source code và đóng gói JAR
COPY src src
RUN ./mvnw -B package -DskipTests

# ============================================================================
# Stage 2: Lightweight Production Runtime (Eclipse Temurin JRE 21 Alpine)
# ============================================================================
FROM eclipse-temurin:21-jre-alpine AS runtime
WORKDIR /app

# Cài curl phục vụ HEALTHCHECK và tạo user non-root tăng bảo mật
RUN apk add --no-cache curl \
    && addgroup -S culinova \
    && adduser -S culinova -G culinova

COPY --from=build /app/target/*.jar /app/app.jar
RUN mkdir -p /app/uploads && chown -R culinova:culinova /app

USER culinova

ENV PORT=8090
ENV JAVA_OPTS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0 -Djava.security.egd=file:/dev/./urandom"

EXPOSE 8090

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
    CMD sh -c 'curl -fsS "http://127.0.0.1:${PORT:-8090}/api/v1/health" || exit 1'

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -Dserver.port=${PORT:-8090} -jar /app/app.jar"]
