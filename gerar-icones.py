"""
Gera os ícones PNG necessários para o PWA.
Execute: python3 gerar-icones.py
Requer: pip install Pillow
"""
try:
    from PIL import Image, ImageDraw, ImageFont
    import os

    sizes = [72, 96, 128, 192, 512]
    bg_color = (15, 15, 15)       # #0f0f0f
    accent   = (66, 133, 244)     # #4285f4
    out_dir  = "."

    for size in sizes:
        img = Image.new("RGBA", (size, size), bg_color)
        draw = ImageDraw.Draw(img)

        # Fundo arredondado (ícone maskable — área segura = 80 %)
        margin = int(size * 0.1)
        r = int(size * 0.22)
        draw.rounded_rectangle([margin, margin, size-margin, size-margin],
                                radius=r, fill=accent)

        # Câmera simplificada
        cx, cy = size // 2, size // 2
        body_w = int(size * 0.46)
        body_h = int(size * 0.34)
        body_r = int(size * 0.07)
        bx = cx - body_w // 2
        by = cy - body_h // 2 + int(size * 0.03)
        draw.rounded_rectangle([bx, by, bx+body_w, by+body_h],
                                radius=body_r, fill=(255,255,255,220))

        # Lens
        lens_r = int(size * 0.12)
        draw.ellipse([cx-lens_r, cy-lens_r+int(size*0.03),
                      cx+lens_r, cy+lens_r+int(size*0.03)],
                     fill=accent)
        inner_r = int(size * 0.07)
        draw.ellipse([cx-inner_r, cy-inner_r+int(size*0.03),
                      cx+inner_r, cy+inner_r+int(size*0.03)],
                     fill=(200, 220, 255, 200))

        # Flash bump
        bump_w = int(size * 0.1)
        bump_h = int(size * 0.055)
        draw.rounded_rectangle([bx + int(size*0.07),
                                 by - bump_h,
                                 bx + int(size*0.07) + bump_w,
                                 by + 2],
                                radius=int(size*0.02),
                                fill=(255,255,255,200))

        path = os.path.join(out_dir, f"icon-{size}.png")
        img.save(path, "PNG")
        print(f"  ✓ {path}")

    print("\nÍcones gerados com sucesso!")
    print("Coloque-os na mesma pasta do galeria-fotos.html")

except ImportError:
    print("Pillow não instalado.")
    print("Execute: pip install Pillow")
    print("Ou gere ícones em: https://maskable.app/editor")
