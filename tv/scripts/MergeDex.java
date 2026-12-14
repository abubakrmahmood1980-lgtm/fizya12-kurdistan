import java.io.*;
import java.nio.file.*;
import java.util.Enumeration;
import java.util.zip.*;

/**
 * Merges classes.dex into an aapt2-linked APK cleanly while:
 * 1) Normalizing Windows backslashes (\) to POSIX forward slashes (/) so Android AssetManager works reliably.
 * 2) Preserving resources.arsc as uncompressed ZIP_STORED (required by Android 11–16+).
 */
public class MergeDex {
    public static void main(String[] args) throws Exception {
        File inApk = new File(args[0]);
        File dexFile = new File(args[1]);
        File outApk = new File(args[2]);

        try (ZipFile zipIn = new ZipFile(inApk);
             ZipOutputStream zipOut = new ZipOutputStream(new BufferedOutputStream(new FileOutputStream(outApk)))) {

            Enumeration<? extends ZipEntry> entries = zipIn.entries();
            byte[] buf = new byte[16384];

            while (entries.hasMoreElements()) {
                ZipEntry entry = entries.nextElement();
                String name = entry.getName().replace('\\', '/');
                if (name.equals("classes.dex")) continue;

                byte[] data;
                try (InputStream is = zipIn.getInputStream(entry);
                     ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
                    int r;
                    while ((r = is.read(buf)) != -1) baos.write(buf, 0, r);
                    data = baos.toByteArray();
                }

                ZipEntry outEntry = new ZipEntry(name);
                if (name.equals("resources.arsc") || entry.getMethod() == ZipEntry.STORED) {
                    outEntry.setMethod(ZipEntry.STORED);
                    outEntry.setSize(data.length);
                    outEntry.setCompressedSize(data.length);
                    CRC32 crc = new CRC32();
                    crc.update(data);
                    outEntry.setCrc(crc.getValue());
                } else {
                    outEntry.setMethod(ZipEntry.DEFLATED);
                }

                zipOut.putNextEntry(outEntry);
                zipOut.write(data);
                zipOut.closeEntry();
            }

            byte[] dexBytes = Files.readAllBytes(dexFile.toPath());
            ZipEntry dexEntry = new ZipEntry("classes.dex");
            dexEntry.setMethod(ZipEntry.DEFLATED);
            zipOut.putNextEntry(dexEntry);
            zipOut.write(dexBytes);
            zipOut.closeEntry();
        }
        System.out.println("Merged DEX cleanly into Smart TV APK (POSIX paths + STORED resources.arsc).");
    }
}
