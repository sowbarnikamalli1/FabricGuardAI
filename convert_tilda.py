import os
import shutil

SOURCE = r"C:\Users\DELL\OneDrive\Desktop\FabricGuardAI-Complete\dataset\TILDA-OBB\TILDA-OBB\TILDA-OBB-ALL"

OUTPUT = r"C:\Users\DELL\OneDrive\Desktop\FabricGuardAI-Complete\dataset\fabric-yolo"

# Original TILDA classes
# 0 = Cut
# 1 = Foreign Object
# 2 = Hole
# 3 = Stain
# 4 = Thread Defect

# New FabricGuardAI classes
# 0 = tear
# 1 = hole
# 2 = stain
# 3 = thread_defect

CLASS_MAP = {
    0: 0,
    2: 1,
    3: 2,
    4: 3
}

SPLITS = {
    "train": "train",
    "valid": "val",
    "test": "test"
}


def convert_obb_to_bbox(coords):
    xs = coords[0::2]
    ys = coords[1::2]

    xmin = min(xs)
    xmax = max(xs)
    ymin = min(ys)
    ymax = max(ys)

    x_center = (xmin + xmax) / 2
    y_center = (ymin + ymax) / 2
    width = xmax - xmin
    height = ymax - ymin

    # Keep coordinates inside valid YOLO range
    x_center = max(0.0, min(1.0, x_center))
    y_center = max(0.0, min(1.0, y_center))
    width = max(0.0, min(1.0, width))
    height = max(0.0, min(1.0, height))

    return x_center, y_center, width, height


def process_split(source_split, output_split):

    source_images = os.path.join(SOURCE, source_split, "images")
    source_labels = os.path.join(SOURCE, source_split, "labels")

    output_images = os.path.join(OUTPUT, "images", output_split)
    output_labels = os.path.join(OUTPUT, "labels", output_split)

    os.makedirs(output_images, exist_ok=True)
    os.makedirs(output_labels, exist_ok=True)

    image_files = [
        f for f in os.listdir(source_images)
        if f.lower().endswith((".jpg", ".jpeg", ".png"))
    ]

    copied = 0
    skipped = 0

    for image_file in image_files:

        base_name = os.path.splitext(image_file)[0]

        source_image = os.path.join(source_images, image_file)
        source_label = os.path.join(source_labels, base_name + ".txt")

        output_image = os.path.join(output_images, image_file)
        output_label = os.path.join(output_labels, base_name + ".txt")

        if not os.path.exists(source_label):
            skipped += 1
            continue

        new_labels = []

        with open(source_label, "r") as f:
            lines = f.readlines()

        for line in lines:

            parts = line.strip().split()

            if len(parts) != 9:
                print("WARNING: Unexpected label format:", source_label)
                continue

            old_class = int(parts[0])

            # Ignore Foreign Object
            if old_class not in CLASS_MAP:
                continue

            new_class = CLASS_MAP[old_class]

            coords = list(map(float, parts[1:]))

            x_center, y_center, width, height = convert_obb_to_bbox(coords)

            new_labels.append(
                f"{new_class} "
                f"{x_center:.6f} "
                f"{y_center:.6f} "
                f"{width:.6f} "
                f"{height:.6f}"
            )

        # Copy image
        shutil.copy2(source_image, output_image)

        # Write converted labels
        with open(output_label, "w") as f:
            f.write("\n".join(new_labels))

        copied += 1

    print(
        f"{output_split}: "
        f"{copied} images processed, "
        f"{skipped} skipped"
    )


# Process all splits
for source_split, output_split in SPLITS.items():
    process_split(source_split, output_split)


# Create data.yaml
yaml_path = os.path.join(OUTPUT, "data.yaml")

with open(yaml_path, "w") as f:
    f.write("""path: C:/Users/DELL/OneDrive/Desktop/FabricGuardAI-Complete/dataset/fabric-yolo

train: images/train
val: images/val
test: images/test

names:
  0: tear
  1: hole
  2: stain
  3: thread_defect
""")

print()
print("========================================")
print("DATASET CONVERSION COMPLETED")
print("========================================")
print("Output:", OUTPUT)
print("data.yaml created successfully")