FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S engageflow && adduser -S engageflow -G engageflow
USER engageflow
COPY target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
