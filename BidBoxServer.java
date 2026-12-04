import com.sun.net.httpserver.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.Executors;

public class BidBoxServer {
  static Path DATA=Paths.get("data");
  static List<Map<String,String>> read(String file) throws Exception {
    List<String> lines=Files.readAllLines(DATA.resolve(file),StandardCharsets.UTF_8);
    List<Map<String,String>> out=new ArrayList<>(); if(lines.isEmpty()) return out;
    List<String> headers=parse(lines.get(0));
    for(int i=1;i<lines.size();i++){ if(lines.get(i).isBlank())continue; List<String> vals=parse(lines.get(i)); Map<String,String> m=new LinkedHashMap<>(); for(int j=0;j<headers.size();j++)m.put(headers.get(j),j<vals.size()?vals.get(j):""); out.add(m); }
    return out;
  }
  static List<String> parse(String s){ List<String>a=new ArrayList<>();StringBuilder b=new StringBuilder();boolean q=false;for(int i=0;i<s.length();i++){char c=s.charAt(i);if(c=='"'){if(q&&i+1<s.length()&&s.charAt(i+1)=='"'){b.append('"');i++;}else q=!q;}else if(c==','&&!q){a.add(b.toString());b.setLength(0);}else b.append(c);}a.add(b.toString());return a; }
  static String esc(String s){return s.replace("\\","\\\\").replace("\"","\\\"").replace("\n","\\n").replace("\r","");}
  static String obj(Map<String,String> m){StringJoiner j=new StringJoiner(",","{","}");m.forEach((k,v)->j.add("\""+esc(k)+"\":\""+esc(v)+"\""));return j.toString();}
  static String arr(List<Map<String,String>> rows){StringJoiner j=new StringJoiner(",","[","]");rows.forEach(x->j.add(obj(x)));return j.toString();}
  static void send(HttpExchange x,int code,String body)throws IOException{x.getResponseHeaders().set("Content-Type","application/json; charset=utf-8");x.getResponseHeaders().set("Access-Control-Allow-Origin","*");x.getResponseHeaders().set("Access-Control-Allow-Headers","Content-Type");x.getResponseHeaders().set("Access-Control-Allow-Methods","GET,POST,OPTIONS");byte[] b=body.getBytes(StandardCharsets.UTF_8);x.sendResponseHeaders(code,b.length);x.getResponseBody().write(b);x.close();}
  static Map<String,String> body(HttpExchange x)throws Exception{String s=new String(x.getRequestBody().readAllBytes(),StandardCharsets.UTF_8);Map<String,String> m=new HashMap<>();java.util.regex.Matcher z=java.util.regex.Pattern.compile("\\\"([^\\\"]+)\\\"\\s*:\\s*\\\"([^\\\"]*)\\\"").matcher(s);while(z.find())m.put(z.group(1),z.group(2));return m;}
  static void append(String file,List<String> vals)throws Exception{String line=String.join(",",vals.stream().map(v->"\""+v.replace("\"","\"\"")+"\"").toList());Files.writeString(DATA.resolve(file),System.lineSeparator()+line,StandardCharsets.UTF_8,StandardOpenOption.APPEND);}
  public static void main(String[] args)throws Exception{
    if(args.length>0)DATA=Paths.get(args[0]);
    int port=args.length>1?Integer.parseInt(args[1]):8080;
    HttpServer server=HttpServer.create(new InetSocketAddress(port),0);server.setExecutor(Executors.newCachedThreadPool());
    server.createContext("/api/",x->{try{String p=x.getRequestURI().getPath();if(x.getRequestMethod().equals("OPTIONS")){send(x,204,"");return;}
      if(p.equals("/api/stats")){var c=read("customers.csv");var pr=read("providers.csv");var ca=read("categories.csv");var r=read("requirements.csv");var b=read("bids.csv");var rv=read("reviews.csv");double budget=medianMean(r,"budget"),bid=medianMean(b,"bid_amount"),rating=medianMean(rv,"rating");send(x,200,"{\"customers\":"+c.size()+",\"providers\":"+pr.size()+",\"categories\":"+ca.size()+",\"requirements\":"+r.size()+",\"bids\":"+b.size()+",\"reviews\":"+rv.size()+",\"averageBudget\":"+budget+",\"averageBid\":"+bid+",\"averageRating\":"+rating+"}");}
      else if(p.equals("/api/requirements")){send(x,200,arr(read("requirements.csv")));}
      else if(p.equals("/api/categories")){send(x,200,arr(read("categories.csv")));}
      else if(p.equals("/api/providers")){send(x,200,arr(read("providers.csv")));}
      else if(p.equals("/api/bids")){if(x.getRequestMethod().equals("GET"))send(x,200,arr(read("bids.csv")));else{Map<String,String> m=body(x);String[] keys={"requirement_id","provider_id","bid_amount","delivery_days","bid_status"};for(String k:keys)if(!m.containsKey(k)||m.get(k).isBlank())throw new IllegalArgumentException("Missing field: "+k);if(read("requirements.csv").stream().noneMatch(r->r.get("requirement_id").equals(m.get("requirement_id"))))throw new IllegalArgumentException("Choose an existing requirement.");if(read("providers.csv").stream().noneMatch(r->r.get("provider_id").equals(m.get("provider_id"))))throw new IllegalArgumentException("Choose an existing provider.");double amount=Double.parseDouble(m.get("bid_amount"));int days=Integer.parseInt(m.get("delivery_days"));if(amount<=0||days<1||days>365)throw new IllegalArgumentException("Enter a positive offer and delivery time from 1 to 365 days.");int id=read("bids.csv").stream().mapToInt(z->(int)num(z.get("bid_id"))).max().orElse(0)+1;append("bids.csv",List.of(""+id,m.get("requirement_id"),m.get("provider_id"),m.get("bid_amount"),m.get("delivery_days"),"Pending"));send(x,201,"{\"message\":\"Bid saved to bids.csv\",\"bid_id\":"+id+"}");}}
      else if(p.equals("/api/reviews")){send(x,200,arr(read("reviews.csv")));}
      else send(x,404,"{\"error\":\"Not found\"}");
    }catch(Exception e){send(x,400,"{\"error\":\""+esc(e.getMessage()==null?"Bad request":e.getMessage())+"\"}");}});
    server.start();System.out.println("BidBox API running at http://localhost:"+port);
  }
  static double medianMean(List<Map<String,String>> rows,String key){List<Double> values=new ArrayList<>();for(var row:rows){String raw=row.get(key);if(raw==null||raw.isBlank())continue;try{values.add(Double.parseDouble(raw));}catch(NumberFormatException ignored){}}if(values.isEmpty()||rows.isEmpty())return 0;List<Double> sorted=new ArrayList<>(values);Collections.sort(sorted);int n=sorted.size();double median=n%2==0?(sorted.get(n/2-1)+sorted.get(n/2))/2.0:sorted.get(n/2);return (values.stream().mapToDouble(Double::doubleValue).sum()+median*(rows.size()-values.size()))/rows.size();}
  static double num(String s){try{return Double.parseDouble(s);}catch(Exception e){return 0;}}
}


