plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val defaultAppUrl: String = (project.findProperty("MITRADESK_APP_URL") as String?)
    ?: "https://ais-pre-gn4ko4g6s6atvzf66qmrhw-515426382523.asia-east1.run.app"

android {
    namespace = "com.mitradesk.app"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.mitradesk.app"
        minSdk = 26
        targetSdk = 34
        versionCode = 2
        versionName = "1.1.0"
        buildConfigField("String", "DEFAULT_APP_URL", "\"$defaultAppUrl\"")
    }

    buildFeatures {
        buildConfig = true
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        debug {
            applicationIdSuffix = ""
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.webkit:webkit:1.11.0")
}
