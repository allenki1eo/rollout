import java.nio.file.*;
import java.util.*;
import java.util.jar.JarFile;
import java.io.OutputStream;

// JDK 21 source launcher. Password prompts belong to keytool and jarsigner.
class SignRollout {
    static void run(String command, String... args) throws Exception {
        var cmd = new ArrayList<String>();
        cmd.add(Path.of(System.getProperty("java.home"),"bin",command+
            (System.getProperty("os.name").startsWith("Windows")?".exe":"")).toString());
        cmd.addAll(List.of(args));
        if(new ProcessBuilder(cmd).inheritIO().start().waitFor()!=0)
            throw new IllegalStateException(command+" failed");
    }
    public static void main(String[] args) throws Exception {
        if(args.length!=2 && !(args.length==1 && args[0].equals("--new"))){
            System.err.println("Use --new only for your first upload key, or provide an existing keystore path and alias.");
            System.exit(2);
        }
        Path input=Path.of("Rollout-unsigned.aab");
        Path result=Path.of("Rollout-upload.aab");
        if(!Files.isRegularFile(input) || Files.exists(result))throw new IllegalStateException("Check input and output filenames");
        boolean fresh=args.length==1;
        Path key=fresh?Path.of(System.getProperty("user.home"),".rollout","upload.p12"):Path.of(args[0]);
        String alias=fresh?"upload":args[1];
        if(fresh){
            if(Files.exists(key))throw new IllegalStateException("Existing key at "+key);
            Files.createDirectories(key.getParent());
            System.out.println("Back up the key and password separately. Private key location "+key);
            run("keytool","-genkeypair","-keystore",key.toString(),"-storetype","PKCS12","-alias",alias,
                "-keyalg","RSA","-keysize","3072","-validity","10000","-dname","CN=Rollout Upload");
        }
        if(!Files.isRegularFile(key))throw new IllegalStateException("Missing key");
        Path temp=Files.createTempFile(Path.of("."),"signed-",".aab");
        try {
            run("jarsigner","-keystore",key.toString(),"-signedjar",temp.toString(),input.toString(),alias);
            run("jarsigner","-verify",temp.toString());
            try(var jar=new JarFile(temp.toFile(),true)){
                for(var entry:Collections.list(jar.entries())){
                    if(entry.isDirectory()||entry.getName().startsWith("META-INF/"))continue;
                    try(var in=jar.getInputStream(entry)){in.transferTo(OutputStream.nullOutputStream());}
                    if(entry.getCodeSigners()==null)throw new SecurityException("Unsigned file "+entry);
                }
            }
            Files.move(temp,result);
            System.out.println("Verified "+result);
        } finally {Files.deleteIfExists(temp);}
    }
}
