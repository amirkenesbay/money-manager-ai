plugins {
    kotlin("kapt")
}

val chatMachinistVersion: String by project
val chatMachinistMongoVersion: String by project

dependencies {
    implementation(project(":core"))
    implementation("com.chatmachinist:chat-machinist:$chatMachinistVersion")
    implementation("com.chatmachinist:chat-machinist-mongo-persistence-starter:$chatMachinistMongoVersion")
    implementation("org.jetbrains.kotlin:kotlin-reflect")
    implementation("com.github.sps.junidecode:junidecode:0.3")
    implementation("com.microsoft.playwright:playwright:1.49.0")
    implementation("org.jcodec:jcodec:0.2.5")
    implementation("org.jcodec:jcodec-javase:0.2.5")
    kapt("org.springframework.boot:spring-boot-configuration-processor")

    testImplementation("org.springframework.boot:spring-boot-starter-test")
    testImplementation(testFixtures(project(":core")))
    testImplementation(kotlin("test"))
}

val manualTag = "manual"

tasks.test {
    useJUnitPlatform { excludeTags(manualTag) }
}

tasks.register<Test>("renderCardManual") {
    group = "verification"
    testClassesDirs = sourceSets.test.get().output.classesDirs
    classpath = sourceSets.test.get().runtimeClasspath
    useJUnitPlatform { includeTags(manualTag) }
    outputs.upToDateWhen { false }
    testLogging.showStandardStreams = true
    systemProperty("cardAnimator.output", providers.gradleProperty("cardOutput").getOrElse("build/jvm-card.mp4"))
}

val playwrightCliJars = listOf("playwright-", "driver-", "driver-bundle-", "gson-", "opentest4j-")

tasks.register<Copy>("playwrightCli") {
    from(configurations.runtimeClasspath.map { jars -> jars.filter { jar -> playwrightCliJars.any(jar.name::startsWith) } })
    into(layout.buildDirectory.dir("playwright-cli"))
}
