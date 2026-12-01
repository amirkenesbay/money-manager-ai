FROM eclipse-temurin:21-jdk AS builder

WORKDIR /app

COPY gradlew settings.gradle.kts build.gradle.kts gradle.properties ./
COPY gradle ./gradle
COPY core/build.gradle.kts core/
COPY bot/build.gradle.kts bot/
COPY web/build.gradle.kts web/
COPY app/build.gradle.kts app/

RUN --mount=type=secret,id=gpr_user \
    --mount=type=secret,id=gpr_key \
    GITHUB_ACTOR=$(cat /run/secrets/gpr_user) \
    GITHUB_TOKEN=$(cat /run/secrets/gpr_key) \
    ./gradlew --no-daemon :app:dependencies || true

RUN --mount=type=secret,id=gpr_user \
    --mount=type=secret,id=gpr_key \
    GITHUB_ACTOR=$(cat /run/secrets/gpr_user) \
    GITHUB_TOKEN=$(cat /run/secrets/gpr_key) \
    ./gradlew --no-daemon :bot:playwrightCli

COPY core/src core/src
COPY bot/src bot/src
COPY web/src web/src
COPY app/src app/src

RUN --mount=type=secret,id=gpr_user \
    --mount=type=secret,id=gpr_key \
    GITHUB_ACTOR=$(cat /run/secrets/gpr_user) \
    GITHUB_TOKEN=$(cat /run/secrets/gpr_key) \
    ./gradlew --no-daemon --refresh-dependencies :app:bootJar -x test

FROM eclipse-temurin:21-jre

WORKDIR /app

ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

RUN --mount=type=bind,from=builder,source=/app/bot/build/playwright-cli,target=/opt/playwright-cli \
    java -cp "/opt/playwright-cli/*" com.microsoft.playwright.CLI install --with-deps --only-shell chromium \
    && apt-get install -y --no-install-recommends fonts-noto-core fonts-noto-color-emoji \
    && rm -rf /var/lib/apt/lists/* \
    && chmod -R a+rX /ms-playwright

ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

RUN useradd --system --create-home --shell /bin/false app
USER app

COPY --from=builder /app/app/build/libs/*.jar app.jar

ENV JAVA_OPTS="-XX:MaxRAMPercentage=75"

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]