# Base images are pinned as tag@digest across web/sites/* and services/*;
# bump the tag and the digest together.
FROM maven:3.10.0-eclipse-temurin-25-alpine@sha256:908342738213796918a85cffc2065924ba82e4a9ab87d2756073e01da6b05d78 AS build
WORKDIR /workspace
COPY services/pom.xml .
# Checkstyle runs in the validate phase, so the build image needs the shared
# configuration at the multi-module root (${maven.multiModuleProjectDirectory}).
COPY services/checkstyle.xml .
COPY services/shared/pom.xml shared/pom.xml
COPY services/identity/pom.xml identity/pom.xml
COPY services/messaging/pom.xml messaging/pom.xml
COPY services/assets/pom.xml assets/pom.xml
# Dependencies resolve in their own layer, keyed only by the POMs. Source edits
# then reuse the local repository instead of asking Maven Central for every
# artifact again (anonymous clients get HTTP 429 on those bursts). -U makes the
# retry revisit an artifact the previous attempt failed to resolve.
RUN for attempt in 1 2 3; do \
      mvn -U -q -pl assets -am -DskipTests dependency:go-offline && break; \
      if [ "$attempt" = 3 ]; then exit 1; fi; \
      sleep $((attempt * 20)); \
    done
COPY services/shared/src shared/src
COPY services/assets/src assets/src
# The only step that can still touch the network; three bounded attempts keep a
# transient 429 from failing a tag build.
RUN for attempt in 1 2 3; do \
      mvn -U -q -pl assets -am -DskipTests package && break; \
      if [ "$attempt" = 3 ]; then exit 1; fi; \
      sleep $((attempt * 20)); \
    done

FROM eclipse-temurin:25-jre-alpine@sha256:e1898fd6a11fc965a994d8ace186fd3585aeb636cf8f05f47a723fcfee0b0918
WORKDIR /app
# uid/gid pinned: /media is a host bind mount on the server (ansible chowns
# /var/lib/apps/media to 100:100). Alpine already owns GID 100 as `users`, so
# create the app user with that group instead of adding a conflicting group.
RUN adduser -S -u 100 -G users app
RUN mkdir -p /media && chown app:users /media
COPY --from=build /workspace/assets/target/assets.jar /app/app.jar
USER app
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
