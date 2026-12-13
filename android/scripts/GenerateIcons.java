import java.awt.*;
import java.awt.geom.*;
import java.awt.image.BufferedImage;
import java.io.File;
import javax.imageio.ImageIO;

public class GenerateIcons {
    public static void main(String[] args) throws Exception {
        File resDir = new File(args.length > 0 ? args[0] : "app/src/main/res");
        String[][] densities = {
            {"mipmap-mdpi", "48"},
            {"mipmap-hdpi", "72"},
            {"mipmap-xhdpi", "96"},
            {"mipmap-xxhdpi", "144"},
            {"mipmap-xxxhdpi", "192"}
        };
        for (String[] d : densities) {
            File outDir = new File(resDir, d[0]);
            if (!outDir.exists() && !outDir.mkdirs()) {
                throw new RuntimeException("Failed to create dir: " + outDir);
            }
            int size = Integer.parseInt(d[1]);
            ImageIO.write(renderIcon(size, false), "png", new File(outDir, "ic_launcher.png"));
            ImageIO.write(renderIcon(size, true), "png", new File(outDir, "ic_launcher_round.png"));
        }
        System.out.println("Generated 10 crisp PNG launcher icons across all 5 densities.");
    }

    private static BufferedImage renderIcon(int size, boolean round) {
        BufferedImage img = new BufferedImage(size, size, BufferedImage.TYPE_INT_ARGB);
        Graphics2D g = img.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.setRenderingHint(RenderingHints.KEY_STROKE_CONTROL, RenderingHints.VALUE_STROKE_PURE);

        double pad = size * 0.04;
        double span = size - 2 * pad;
        Shape clipShape = round
                ? new Ellipse2D.Double(pad, pad, span, span)
                : new RoundRectangle2D.Double(pad, pad, span, span, size * 0.24, size * 0.24);

        g.setClip(clipShape);

        // Radial deep sapphire-obsidian background
        RadialGradientPaint bgPaint = new RadialGradientPaint(
                new Point2D.Float(size * 0.48f, size * 0.42f),
                size * 0.62f,
                new float[]{0.0f, 0.6f, 1.0f},
                new Color[]{new Color(0x16, 0x2f, 0x5c), new Color(0x0c, 0x18, 0x33), new Color(0x08, 0x0c, 0x17)}
        );
        g.setPaint(bgPaint);
        g.fillRect(0, 0, size, size);

        // Subtle outer border ring
        g.setStroke(new BasicStroke((float) Math.max(1.2, size * 0.022)));
        g.setColor(new Color(56, 189, 248, 70));
        g.draw(clipShape);

        double cx = size * 0.5;
        double cy = size * 0.5;
        double rx = size * 0.34;
        double ry = size * 0.135;
        float strokeW = (float) Math.max(1.6, size * 0.038);

        // 3 Physics Atom Orbits (0, +60, -60 deg)
        Color[] orbitColors = {
            new Color(0x38, 0xbd, 0xf8), // Sky cyan
            new Color(0x81, 0x8c, 0xf8), // Indigo
            new Color(0x34, 0xd3, 0x99)  // Emerald
        };
        double[] angles = {0.0, 60.0, -60.0};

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
        double er = size * 0.042;
        for (int i = 0; i < 3; i++) {
            g.setColor(electronColors[i]);
            g.fill(new Ellipse2D.Double(electrons[i][0] - er, electrons[i][1] - er, er * 2, er * 2));
        }

        // Golden Nucleus Halo + Core
        double haloR = size * 0.135;
        RadialGradientPaint halo = new RadialGradientPaint(
                new Point2D.Float((float) cx, (float) cy),
                (float) haloR,
                new float[]{0.0f, 1.0f},
                new Color[]{new Color(251, 191, 36, 150), new Color(251, 191, 36, 0)}
        );
        g.setPaint(halo);
        g.fill(new Ellipse2D.Double(cx - haloR, cy - haloR, haloR * 2, haloR * 2));

        double coreR = size * 0.082;
        g.setColor(new Color(0xfb, 0xbf, 0x24));
        g.fill(new Ellipse2D.Double(cx - coreR, cy - coreR, coreR * 2, coreR * 2));

        double hiR = size * 0.028;
        g.setColor(new Color(0xfe, 0xf3, 0xc7));
        g.fill(new Ellipse2D.Double(cx - coreR * 0.35 - hiR, cy - coreR * 0.35 - hiR, hiR * 2, hiR * 2));

        g.dispose();
        return img;
    }
}
