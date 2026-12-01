
#include "esp_camera.h"

// AI Thinker ESP32-CAM camera pin mapping
#define PWDN_GPIO_NUM     32
#define RESET_GPIO_NUM    -1
#define XCLK_GPIO_NUM      0
#define SIOD_GPIO_NUM     26
#define SIOC_GPIO_NUM     27
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// OLED configuration
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET -1
#define OLED_ADDRESS 0x3C

Adafruit_SSD1306 display(
  SCREEN_WIDTH,
  SCREEN_HEIGHT,
  &Wire,
  OLED_RESET
);

// GPIO connections
const int GREEN_LED = 19;
const int RED_LED   = 18;

// Show the current inspection result
void showResult(bool defective) {
  digitalWrite(GREEN_LED, defective ? LOW : HIGH);
  digitalWrite(RED_LED, defective ? HIGH : LOW);

  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);

  display.setTextSize(1);
  display.setCursor(0, 0);
  display.println("FabricGuardAI");
  display.println("----------------");

  display.setTextSize(2);
  display.setCursor(0, 24);

  if (defective) {
    display.println("DEFECT!");
    display.setTextSize(1);
    display.setCursor(0, 49);
    display.println("Check fabric");
  } else {
    display.println("GOOD");
    display.setTextSize(1);
    display.setCursor(0, 49);
    display.println("Fabric passed");
  }

  display.display();

  Serial.println(
    defective ? "RESULT: DEFECT DETECTED"
              : "RESULT: GOOD FABRIC"
  );
}

void testHardware() {
  // Test green LED
  digitalWrite(RED_LED, LOW);
  digitalWrite(GREEN_LED, HIGH);
  delay(700);

  // Test red LED
  digitalWrite(GREEN_LED, LOW);
  digitalWrite(RED_LED, HIGH);
  delay(700);

  // Return to good status
  digitalWrite(RED_LED, LOW);
  showResult(false);
}

void setup() {
  Serial.begin(115200);

  pinMode(GREEN_LED, OUTPUT);
  pinMode(RED_LED, OUTPUT);

  digitalWrite(GREEN_LED, LOW);
  digitalWrite(RED_LED, LOW);

  // Start I2C on GPIO 21 (SDA) and GPIO 22 (SCL)
  Wire.begin(21, 22);

  if (!display.begin(
        SSD1306_SWITCHCAPVCC,
        OLED_ADDRESS)) {
    Serial.println("OLED not detected!");
    while (true) {
      delay(1000);
    }
  }

  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(2);
  display.setCursor(0, 10);
  display.println("FabricGuard");
  display.setTextSize(1);
  display.println("Hardware starting...");
  display.display();

  delay(1500);

  Serial.println();
  Serial.println("FabricGuardAI Hardware Test");
  Serial.println("G = Good fabric");
  Serial.println("D = Defective fabric");
  Serial.println("T = Test LEDs");

  testHardware();
}

void loop() {
  if (Serial.available() > 0) {
    char command = Serial.read();

    if (command == 'G' || command == 'g') {
      showResult(false);
    }
    else if (command == 'D' || command == 'd') {
      showResult(true);
    }
    else if (command == 'T' || command == 't') {
      testHardware();
    }
  }
}


#define Y9_GPIO_NUM       35
#define Y8_GPIO_NUM       34
#define Y7_GPIO_NUM       39
#define Y6_GPIO_NUM       36
#define Y5_GPIO_NUM       21
#define Y4_GPIO_NUM       19
#define Y3_GPIO_NUM       18
#define Y2_GPIO_NUM        5

#define VSYNC_GPIO_NUM    25
#define HREF_GPIO_NUM     23
#define PCLK_GPIO_NUM     22

void setup() {
  Serial.begin(115200);
  delay(1500);

  Serial.println("FabricGuardAI Camera Test");

  camera_config_t config = {};

  config.ledc_channel = LEDC_CHANNEL_0;
  config.ledc_timer = LEDC_TIMER_0;

  config.pin_d0 = Y2_GPIO_NUM;
  config.pin_d1 = Y3_GPIO_NUM;
  config.pin_d2 = Y4_GPIO_NUM;
  config.pin_d3 = Y5_GPIO_NUM;
  config.pin_d4 = Y6_GPIO_NUM;
  config.pin_d5 = Y7_GPIO_NUM;
  config.pin_d6 = Y8_GPIO_NUM;
  config.pin_d7 = Y9_GPIO_NUM;

  config.pin_xclk = XCLK_GPIO_NUM;
  config.pin_pclk = PCLK_GPIO_NUM;
  config.pin_vsync = VSYNC_GPIO_NUM;
  config.pin_href = HREF_GPIO_NUM;

  config.pin_sccb_sda = SIOD_GPIO_NUM;
  config.pin_sccb_scl = SIOC_GPIO_NUM;
  config.pin_pwdn = PWDN_GPIO_NUM;
  config.pin_reset = RESET_GPIO_NUM;

  config.xclk_freq_hz = 20000000;
  config.pixel_format = PIXFORMAT_JPEG;

  if (psramFound()) {
    config.frame_size = FRAMESIZE_VGA;
    config.jpeg_quality = 12;
    config.fb_count = 2;
    config.grab_mode = CAMERA_GRAB_LATEST;
    config.fb_location = CAMERA_FB_IN_PSRAM;
  } else {
    config.frame_size = FRAMESIZE_QVGA;
    config.jpeg_quality = 15;
    config.fb_count = 1;
    config.grab_mode = CAMERA_GRAB_WHEN_EMPTY;
    config.fb_location = CAMERA_FB_IN_DRAM;
  }

  esp_err_t err = esp_camera_init(&config);

  if (err != ESP_OK) {
    Serial.printf(
      "Camera initialization failed: 0x%x\n", err
    );
    return;
  }

  Serial.println("Camera initialized successfully.");
}

void loop() {
  camera_fb_t *fb = esp_camera_fb_get();

  if (!fb) {
    Serial.println("Image capture failed.");
    delay(2000);
    return;
  }

  Serial.printf(
    "Capture successful! Image size: %u bytes\n",
    (unsigned int)fb->len
  );

  esp_camera_fb_return(fb);

  delay(3000);
}
