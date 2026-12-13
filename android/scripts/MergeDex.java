import java.io.*;
import java.util.*;
import java.util.zip.*;

/**
 * Deterministically merges classes.dex into an aapt2-linked APK while strictly
 * preserving ZIP_STORED (uncompressed) entries such as resources.arsc for Android 11+ compatibility.
 */
public class MergeDex {
    public static void main(String[] args) throws Exception {
        if (args.length < 3) {
            System.err.println("Usage: java MergeDex.java <res_linked.apk> <dex_dir> <unsigned.apk>");
            System.exit(1);
        }
        File inputApk = new File(args[0]);
        File dexDir = new File(args[1]);
        File outputApk = new File(args[2]);

        try (ZipFile zf = new ZipFile(inputApk);
             ZipOutputStream zos = new ZipOutputStream(new BufferedOutputStream(new FileOutputStream(outputApk)))) {

            byte[] buf = new byte[16384];
            Enumeration<? extends ZipEntry> entries = zf.entries();
            while (entries.hasMoreElements()) {
                ZipEntry entry = entries.nextElement();
                String name = entry.getName().replace('\\', '/');
                if (name.startsWith("classes") && name.endsWith(".dex")) {
                    continue;
                }
                ZipEntry outEntry = new ZipEntry(name);
                if (entry.getMethod() == ZipEntry.STORED || "resources.arsc".equals(name)) {
                    byte[] data = readAll(zf.getInputStream(entry), buf);
                    outEntry.setMethod(ZipEntry.STORED);
                    outEntry.setSize(data.length);
                    outEntry.setCompressedSize(data.length);
                    CRC32 crc = new CRC32();
                    crc.update(data);
                    outEntry.setCrc(crc.getValue());
                    zos.putNextEntry(outEntry);
                    zos.write(data);
                    zos.closeEntry();
                } else {
                    outEntry.setMethod(ZipEntry.DEFLATED);
                    zos.putNextEntry(outEntry);
                    try (InputStream in = zf.getInputStream(entry)) {
                        int n;
                        while ((n = in.read(buf)) != -1) {
                            zos.write(buf, 0, n);
                        }
                    }
                    zos.closeEntry();
                }
            }

            File[] dexFiles = dexDir.listFiles((dir, name) -> name.endsWith(".dex"));
            if (dexFiles == null || dexFiles.length == 0) {
                throw new RuntimeException("No .dex files found in " + dexDir);
            }
            Arrays.sort(dexFiles, Comparator.comparing(File::getName));
            for (File dex : dexFiles) {
                ZipEntry dexEntry = new ZipEntry(dex.getName());
                dexEntry.setMethod(ZipEntry.DEFLATED);
                zos.putNextEntry(dexEntry);
                try (InputStream in = new FileInputStream(dex)) {
                    int n;
                    while ((n = in.read(buf)) != -1) {
                        zos.write(buf, 0, n);
                    }
                }
                zos.closeEntry();
            }
        }
        System.out.println("Merged DEX cleanly into " + outputApk.getName() + " (preserving STORED resources.arsc).");
    }

    private static byte[] readAll(InputStream in, byte[] buf) throws IOException {
        try (InputStream src = in; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            int n;
            while ((n = src.read(buf)) != -1) {
                out.write(buf, 0, n);
            }
            return out.toByteArray();
        }
    }
}
