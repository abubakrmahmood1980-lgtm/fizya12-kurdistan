import java.awt.*;
import java.awt.geom.*;
import java.awt.image.BufferedImage;
import java.io.File;
import javax.imageio.ImageIO;

/**
 * Generates opaque RGB Apple AppIcon (1024x1024) and PWA icons (180, 192, 512)
 * with ZERO alpha transparency (required by Apple App Store / Xcode AppIcon validation).
 */
public class GenerateAppleIcons {
    public static void main(String[] args) throws Exception {
        String iosIconPath = args.length > 0
                ? args[0]
                : "c:/Users/Shko/Desktop/Poli 12/Phisice/Fizya12-iOS/Fizya12App/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png";
        String publicDirPath = args.length > 1
                ? args[1]
                : "c:/Users/Shko/Desktop/Poli 12/Phisice/Fizya12-Desktop/public";

        writePng(renderOpaqueIcon(1024), new File(iosIconPath));
        writePng(renderOpaqueIcon(180), new File(publicDirPath, "apple-touch-icon.png"));
        writePng(renderOpaqueIcon(192), new File(publicDirPath, "icon-192.png"));
        writePng(renderOpaqueIcon(512), new File(publicDirPath, "icon-512.png"));
        System.out.println("Generated 4 opaque RGB Apple & PWA icons cleanly (1024, 180, 192, 512).");
    }

    private static void writePng(BufferedImage img, File outFile) throws Exception {
        File parent = outFile.getParentFile();
        if (parent != null && !parent.exists() && !parent.mkdirs()) {
            throw new RuntimeException("Failed to create directory: " + parent);
        }
        ImageIO.write(img, "png", outFile);
    }

    private static BufferedImage renderOpaqueIcon(int size) {
        // Strictly TYPE_INT_RGB (opaque, NO alpha channel!)
        BufferedImage img = new BufferedImage(size, size, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.setRenderingHint(RenderingHints.KEY_STROKE_CONTROL, RenderingHints.VALUE_STROKE_PURE);

        // Full-bleed midnight sapphire-obsidian radial backdrop
        RadialGradientPaint bgPaint = new RadialGradientPaint(
                new Point2D.Float(size * 0.48f, size * 0.40f),
                size * 0.72f,
                new float[]{0.0f, 0.55f, 1.0f},
                new Color[]{
                    new Color(0x17, 0x33, 0x66),
                    new Color(0x0c, 0x19, 0x36),
                    new Color(0x08, 0x0c, 0x17)
                }
        );
        g.setPaint(bgPaint);
        g.fillRect(0, 0, size, size);

        double cx = size * 0.5;
        double cy = size * 0.5;

        // Subtle outer scientific drafting ring
        double ringR = size * 0.405;
        g.setStroke(new BasicStroke((float) Math.max(1.5, size * 0.008)));
        g.setColor(new Color(56, 189, 248, 42));
        g.draw(new Ellipse2D.Double(cx - ringR, cy - ringR, ringR * 2, ringR * 2));

        // 3 Physics Atom Orbits (0, +60, -60 deg)
        double rx = size * 0.35;
        double ry = size * 0.138;
        float strokeW = (float) Math.max(2.0, size * 0.036);

        Color[] orbitColors = {
            new Color(0x38, 0xbd, 0xf8), // Sky sapphire
            new Color(0x81, 0x8c, 0xf8), // Indigo
            new Color(0x34, 0xd3, 0x99)  // Emerald
        };
        double[] angles = {0.0, 60.0, -60.0};

        // Soft glow behind orbits
        for (int i = 0; i < 3; i++) {
            AffineTransform old = g.getTransform();
            g.rotate(Math.toRadians(angles[i]), cx, cy);
            Color c = orbitColors[i];
            g.setColor(new Color(c.getRed(), c.getGreen(), c.getBlue(), 45));
            g.setStroke(new BasicStroke(strokeW * 2.1f, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
            g.draw(new Ellipse2D.Double(cx - rx, cy - ry, rx * 2, ry * 2));
            g.setTransform(old);
        }

        // Crisp main orbits
        for (int i = 0; i < 3; i++) {
            AffineTransform old = g.getTransform();
            g.rotate(Math.toRadians(angles[i]), cx, cy);
            g.setColor(orbitColors[i]);
            g.setStroke(new BasicStroke(strokeW, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));
            g.draw(new Ellipse2D.Double(cx - rx, cy - ry, rx * 2, ry * 2));
            g.setTransform(old);
        }

        // Orbiting electron dots
        double[][] electrons = {
            {cx + rx * 0.96, cy},
            {cx - rx * 0.48, cy - rx * 0.83},
            {cx - rx * 0.48, cy + rx * 0.83}
        };
        Color[] electronColors = {
            new Color(0xe0, 0xf2, 0xfe),
            new Color(0xc7, 0xd2, 0xfe),
            new Color(0xa7, 0xf3, 0xd0)
        };
        double er = size * 0.041;
        for (int i = 0; i < 3; i++) {
            g.setColor(electronColors[i]);
            g.fill(new Ellipse2D.Double(electrons[i][0] - er, electrons[i][1] - er, er * 2, er * 2));
        }

        // Golden Nucleus Halo
        double haloR = size * 0.145;
        RadialGradientPaint halo = new RadialGradientPaint(
                new Point2D.Float((float) cx, (float) cy),
                (float) haloR,
                new float[]{0.0f, 1.0f},
                new Color[]{new Color(251, 191, 36, 165), new Color(251, 191, 36, 0)}
        );
        g.setPaint(halo);
        g.fill(new Ellipse2D.Double(cx - haloR, cy - haloR, haloR * 2, haloR * 2));

        // Core Nucleus
        double coreR = size * 0.084;
        g.setColor(new Color(0xfb, 0xbf, 0x24));
        g.fill(new Ellipse2D.Double(cx - coreR, cy - coreR, coreR * 2, coreR * 2));

        // Specular Highlight on Nucleus
        double hiR = size * 0.028;
        g.setColor(new Color(0xfe, 0xf3, 0xc7));
        g.fill(new Ellipse2D.Double(cx - coreR * 0.34 - hiR, cy - coreR * 0.34 - hiR, hiR * 2, hiR * 2));

        g.dispose();
        return img;
    }
}
