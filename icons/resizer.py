from PIL import Image
import os
import sys

def resize_icon(input_path, output_dir):
    try:
        img = Image.open(input_path)
        sizes = [16, 48, 128, 512]
        
        if not os.path.exists(output_dir):
            os.makedirs(output_dir)

        for size in sizes:
            resized = img.resize((size, size), Image.Resampling.LANCZOS)
            output_path = os.path.join(output_dir, f'icon{size}.png')
            resized.save(output_path)
            print(f'Saved {output_path}')
            
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python script.py <input_image> <output_dir>")
    else:
        resize_icon(sys.argv[1], sys.argv[2])
