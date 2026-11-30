# syntax=docker/dockerfile:1
# Giai đoạn 1: build JAR (JDK + Maven chỉ tồn tại ở giai đoạn này)
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
COPY src ./src
RUN --mount=type=cache,target=/root/.m2 mvn -B -q -DskipTests package

# Giai đoạn 2: image chạy chỉ có JRE, chạy bằng user không phải root
FROM eclipse-temurin:21-jre
RUN apt-get update && apt-get install -y --no-install-recommends curl \
 && rm -rf /var/lib/apt/lists/* \
 && groupadd --system app && useradd --system --gid app app
WORKDIR /app
COPY --from=build /build/target/book-service-2.2.0.jar app.jar
USER app
EXPOSE 8080
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75"
# Không có secret nào trong image: cấu hình đến từ biến môi trường lúc chạy.
ENTRYPOINT ["java", "-jar", "app.jar"]
