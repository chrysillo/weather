plugins { id("com.android.application"); id("org.jetbrains.kotlin.android") }
android {
    namespace = "com.example.ukweather"
    compileSdk = 36
    defaultConfig { applicationId = "com.example.ukweather"; minSdk = 24; targetSdk = 36; versionCode = 1; versionName = "1.0" }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
    buildFeatures { buildConfig = true }
    buildTypes {
        debug {
            // Set to "true" to read the sample forecast in src/debug/assets/mock instead of calling Open-Meteo.
            buildConfigField("boolean", "MOCK_DATA", "false")
        }
        release {
            buildConfigField("boolean", "MOCK_DATA", "false")
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
        }
    }
}
dependencies {
    implementation("androidx.webkit:webkit:1.18.0")
}

// Type check and unit tests for the WebView JS (package.json). Part of `check`, so `./gradlew check` covers both sides.
val jsCheck by tasks.registering(Exec::class) {
    group = "verification"
    description = "Runs npm run check on the WebView JS."
    workingDir = rootProject.projectDir
    commandLine("npm", "run", "check")
}
tasks.named("check") { dependsOn(jsCheck) }
