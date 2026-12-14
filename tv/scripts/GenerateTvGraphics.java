import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.font.TextAttribute;
import java.awt.geom.AffineTransform;
import java.awt.geom.Ellipse2D;
import java.awt.geom.RoundRectangle2D;
import java.awt.image.BufferedImage;
import java.io.File;
import java.util.HashMap;
import java.util.Map;

/**
 * Generates crisp anti-aliased Android TV Leanback banners (320x180 & 640x360)
 * and square TV launcher icons (mdpi..xxxhdpi) using bundled local Kurdish fonts.
 */
public class GenerateTvGraphics {
    public static void main(String[] args) throws Exception {
        File resDir = new File(args[0]);
        File fontsDir = new File(args[1]);

        Font kufiBold = Font.createFont(Font.TRUETYPE_FONT, new File(fontsDir, "NotoKufi-Bold.ttf"));
        Font tajawalBold = Font.createFont(Font.TRUETYPE_FONT, new File(fontsDir, "Tajawal-Bold.ttf"));

        // 1. Widescreen Android TV Leanback Banners
        writeBanner(new File(resDir, "drawable-xhdpi/tv_banner.png"), 640, 360, kufiBold, tajawalBold);
        writeBanner(new File(resDir, "drawable-mdpi/tv_banner.png"), 320, 180, kufiBold, tajawalBold);
        writeBanner(new File(resDir, "drawable/tv_banner.png"), 320, 180, kufiBold, tajawalBold);

        // 2. Square Launcher Icons (for TV app drawers & generic boxes)
        int[][] densities = {
            {48, 0}, {72, 1}, {96, 2}, {144, 3}, {192, 4}
        };
        String[] folders = {"mipmap-mdpi", "mipmap-hdpi", "mipmap-xhdpi", "mipmap-xxhdpi", "mipmap-xxxhdpi"};
        for (int i = 0; i < densities.length; i++) {
            writeSquareIcon(new File(resDir, folders[i] + "/ic_launcher.png"), densities[i][0]);
        }

        System.out.println("Generated Android TV Leanback banners and icons cleanly.");
    }

    private static void writeBanner(File out, int w, int h, Font kufiBase, Font tajawalBase) throws Exception {
        out.getParentFile().mkdirs();
        BufferedImage img = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);

        // Rich midnight sapphire gradient
        GradientPaint bg = new GradientPaint(0, 0, new Color(0x060B19), w, h, new Color(0x0F1E3D));
        g.setPaint(bg);
        g.fillRect(0, 0, w, h);

        // Subtle cyan/indigo radial glow behind atom
        float scale = w / 640f;
        RadialGradientPaint glow = new RadialGradientPaint(
            w * 0.22f, h * 0.50f, w * 0.30f,
            new float[]{0f, 1f},
            new Color[]{new Color(56, 189, 248, 70), new Color(56, 189, 248, 0)}
        );
        g.setPaint(glow);
        g.fillRect(0, 0, w, h);

        // Subtle technical grid lines
        g.setColor(new Color(148, 163, 184, 18));
        g.setStroke(new BasicStroke(1f));
        int step = Math.round(32 * scale);
        for (int x = 0; x < w; x += step) g.drawLine(x, 0, x, h);
        for (int y = 0; y < h; y += step) g.drawLine(0, y, w, y);

        // Physics Atom Emblem on left side
        drawAtom(g, w * 0.21f, h * 0.50f, 92f * scale);

        // Top-right SMART TV badge pill
        float pillW = 204 * scale;
        float pillH = 34 * scale;
        float pillX = w - pillW - 44 * scale;
        float pillY = 66 * scale;
        g.setColor(new Color(56, 189, 248, 36));
        g.fill(new RoundRectangle2D.Float(pillX, pillY, pillW, pillH, 18 * scale, 18 * scale));
        g.setColor(new Color(56, 189, 248, 160));
        g.setStroke(new BasicStroke(1.5f * scale));
        g.draw(new RoundRectangle2D.Float(pillX, pillY, pillW, pillH, 18 * scale, 18 * scale));

        g.setColor(new Color(0x38BDF8));
        g.setFont(new Font("SansSerif", Font.BOLD, Math.round(15 * scale)));
        FontMetrics fmBadge = g.getFontMetrics();
        String badge = "SMART TV  •  OFFLINE";
        int bw = fmBadge.stringWidth(badge);
        g.drawString(badge, pillX + (pillW - bw) / 2f, pillY + (pillH + fmBadge.getAscent() - fmBadge.getDescent()) / 2f);

        // Main Kurdish Title (RTL shaped via Java2D RUN_DIRECTION_RTL)
        Map<TextAttribute, Object> rtlAttrs = new HashMap<>();
        rtlAttrs.put(TextAttribute.RUN_DIRECTION, TextAttribute.RUN_DIRECTION_RTL);

        Font titleFont = kufiBase.deriveFont(Font.BOLD, 44f * scale).deriveFont(rtlAttrs);
        g.setFont(titleFont);
        g.setColor(new Color(0xF8FAFC));
        String title = "فیزیای پۆلی ١٢";
        FontMetrics fmTitle = g.getFontMetrics();
        int tw = fmTitle.stringWidth(title);
        g.drawString(title, w - 44 * scale - tw, 178 * scale);

        // Subtitle
        Font subFont = tajawalBase.deriveFont(Font.BOLD, 24f * scale).deriveFont(rtlAttrs);
        g.setFont(subFont);
        g.setColor(new Color(0xCBD5E1));
        String sub = "زانستی • پڕۆگرامی ٢٠٢٦–٢٠٢٧";
        int sw = g.getFontMetrics().stringWidth(sub);
        g.drawString(sub, w - 44 * scale - sw, 224 * scale);

        // Bottom accent strip (Chapters 1-7)
        Font footFont = tajawalBase.deriveFont(Font.BOLD, 19f * scale).deriveFont(rtlAttrs);
        g.setFont(footFont);
        g.setColor(new Color(0x34D399));
        String foot = "بەشەکانی ١ تا ٧  •  ٣٠٢ پرسیار  •  ١٦٠ فلاش کارت";
        int fw = g.getFontMetrics().stringWidth(foot);
        g.drawString(foot, w - 44 * scale - fw, 274 * scale);

        // Subtle outer accent bottom line
        GradientPaint line = new GradientPaint(0, h - 5 * scale, new Color(0x38BDF8), w, h - 5 * scale, new Color(0xFBBF24));
        g.setPaint(line);
        g.fillRect(0, Math.round(h - 6 * scale), w, Math.round(6 * scale));

        g.dispose();
        ImageIO.write(img, "PNG", out);
    }

    private static void writeSquareIcon(File out, int size) throws Exception {
        out.getParentFile().mkdirs();
        BufferedImage img = new BufferedImage(size, size, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = img.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);

        GradientPaint bg = new GradientPaint(0, 0, new Color(0x070C1A), size, size, new Color(0x13254B));
        g.setPaint(bg);
        g.fillRect(0, 0, size, size);

        drawAtom(g, size / 2f, size / 2f, size * 0.36f);
        g.dispose();
        ImageIO.write(img, "PNG", out);
    }

    private static void drawAtom(Graphics2D g, float cx, float cy, float r) {
        Stroke oldStroke = g.getStroke();
        Color[] orbitColors = {new Color(0x38BDF8), new Color(0x818CF8), new Color(0x34D399)};
        double[] angles = {0.0, Math.PI / 3.0, -Math.PI / 3.0};
        float strokeW = Math.max(2f, r * 0.11f);
        g.setStroke(new BasicStroke(strokeW, BasicStroke.CAP_ROUND, BasicStroke.JOIN_ROUND));

        for (int i = 0; i < 3; i++) {
            AffineTransform saved = g.getTransform();
            g.rotate(angles[i], cx, cy);
            g.setColor(orbitColors[i]);
            g.draw(new Ellipse2D.Float(cx - r, cy - r * 0.40f, r * 2f, r * 0.80f));
            g.setTransform(saved);
        }

        // Golden glowing nucleus
        float nr = r * 0.25f;
        g.setColor(new Color(0xFBBF24));
        g.fill(new Ellipse2D.Float(cx - nr, cy - nr, nr * 2f, nr * 2f));
        g.setColor(new Color(255, 255, 255, 180));
        g.fill(new Ellipse2D.Float(cx - nr * 0.45f, cy - nr * 0.48f, nr * 0.45f, nr * 0.45f));

        g.setStroke(oldStroke);
    }
}
