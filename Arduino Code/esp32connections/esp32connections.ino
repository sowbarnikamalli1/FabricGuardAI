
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
const int BUZZER    = 23;

// Show the current inspection result
void showResult(bool defective) {
  digitalWrite(GREEN_LED, defective ? LOW : HIGH);
  digitalWrite(RED_LED, defective ? HIGH : LOW);

  // Active buzzer: HIGH turns it on
  digitalWrite(BUZZER, defective ? HIGH : LOW);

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
  digitalWrite(BUZZER, LOW);
  digitalWrite(GREEN_LED, HIGH);
  delay(700);

  // Test red LED
  digitalWrite(GREEN_LED, LOW);
  digitalWrite(RED_LED, HIGH);
  delay(700);

  // Test buzzer
  digitalWrite(RED_LED, LOW);
  digitalWrite(BUZZER, HIGH);
  delay(300);
  digitalWrite(BUZZER, LOW);

  // Return to good status
  showResult(false);
}

void setup() {
  Serial.begin(115200);

  pinMode(GREEN_LED, OUTPUT);
  pinMode(RED_LED, OUTPUT);
  pinMode(BUZZER, OUTPUT);

  digitalWrite(GREEN_LED, LOW);
  digitalWrite(RED_LED, LOW);
  digitalWrite(BUZZER, LOW);

  // Start I2C on the selected GPIO pins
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
  Serial.println("T = Test LEDs and buzzer");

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
