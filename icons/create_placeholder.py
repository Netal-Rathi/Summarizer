from PIL import Image, ImageDraw

def create_base(path):
    size = (512, 512)
    # Deep Blue/Black Background
    img = Image.new('RGB', size, color=(5, 10, 20))
    draw = ImageDraw.Draw(img)
    
    c = 256
    
    # Outer Glow/Ring (Cyan)
    r1 = 220
    draw.ellipse((c-r1, c-r1, c+r1, c+r1), outline=(0, 255, 255), width=10)
    
    # Main Orb (Gradient simulation via concentric circles)
    for i in range(180, 0, -5):
        alpha = int(255 * (1 - i/180))
        # Simple solid simulated gradient
        color = (0, 100 + int(155 * (1-i/180)), 255)
        draw.ellipse((c-i, c-i, c+i, c+i), fill=color)

    # Core (White)
    r_core = 50
    draw.ellipse((c-r_core, c-r_core, c+r_core, c+r_core), fill=(255, 255, 255))

    img.save(path)
    print(f"Created {path}")

if __name__ == "__main__":
    create_base('d:/Summarizer/icons/icon_base.png')
