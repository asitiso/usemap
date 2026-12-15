import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.*;
import java.nio.file.*;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.*;
import java.util.zip.*;

// Host-side packaging helper. This class and its dependencies are never embedded in the APK.
public final class BuildPackage {
    public static void main(String[] args) throws Exception {
        Path out = Paths.get("output", "android"), apk = out.resolve("game.apk");
        Path local = Paths.get("output", "local-key", "test.p12");
        char[] password = System.getenv("LANTERN_TEST_PW").toCharArray();
        KeyStore keyStore = KeyStore.getInstance("PKCS12");
        try (InputStream in = Files.newInputStream(local)) { keyStore.load(in,password); }
        PrivateKey key = (PrivateKey) keyStore.getKey("lantern",password);
        X509Certificate cert = (X509Certificate) keyStore.getCertificate("lantern");
        Arrays.fill(password,'\0');
        // Add the bytecode without re-compressing the resources.arsc entry.
        File unsigned = out.resolve("unsigned.apk").toFile();
        try (ZipFile linked = new ZipFile(out.resolve("base.apk").toFile());
             ZipOutputStream zip = new ZipOutputStream(new BufferedOutputStream(new FileOutputStream(unsigned)))) {
            Enumeration<? extends ZipEntry> entries = linked.entries();
            while (entries.hasMoreElements()) {
                ZipEntry e = entries.nextElement();
                ZipEntry z = new ZipEntry(e.getName());
                if (e.getMethod()==ZipEntry.STORED || e.getName().equals("resources.arsc")) {
                    z.setMethod(ZipEntry.STORED);
                    z.setSize(e.getSize());
                    z.setCrc(e.getCrc());
                }
                zip.putNextEntry(z);
                try (InputStream input = linked.getInputStream(e)) { input.transferTo(zip); }
                zip.closeEntry();
            }
            zip.putNextEntry(new ZipEntry("classes.dex"));
            Files.copy(out.resolve("dex/classes.dex"),zip);
            zip.closeEntry();
        }
        ApkSigner.SignerConfig signer = new ApkSigner.SignerConfig.Builder("lantern",key,Collections.singletonList(cert)).build();
        new ApkSigner.Builder(Collections.singletonList(signer))
             .setMinSdkVersion(26).setInputApk(unsigned).setOutputApk(apk.toFile())
             .setAlignmentPreserved(false)
             .setV1SigningEnabled(false).setV2SigningEnabled(true).setV3SigningEnabled(true)
             .setV4SigningEnabled(false).build().sign();
        ApkVerifier.Result result = new ApkVerifier.Builder(apk.toFile()).build().verify();
        if (!result.isVerified() || !result.isVerifiedUsingV2Scheme() || !result.isVerifiedUsingV3Scheme()
               || !result.getSignerCertificates().contains(cert)) throw new IOException(result.getAllErrors().toString());
        try (ZipFile z = new ZipFile(apk.toFile())) {
            if(z.getEntry("resources.arsc").getMethod()!=ZipEntry.STORED) throw new IOException("Compressed resource table");
            for (String file : List.of("assets/game.html","classes.dex")) {
                Path src = out.resolve(file.startsWith("assets")?file:"dex/classes.dex");
                try (InputStream in = z.getInputStream(z.getEntry(file))) {
                    if (!Arrays.equals(in.readAllBytes(),Files.readAllBytes(src))) throw new IOException(file);
                }
            }
        }
        System.out.println("APK signatures v2 + v3, certificate, DEX and bundled game verified.");
    }
}
