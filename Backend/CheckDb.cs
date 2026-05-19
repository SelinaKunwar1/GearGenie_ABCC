using System;
using Npgsql;
class Program
{
    static void Main()
    {
        var connStr = ""Host=localhost;Port=5432;Database=VehiclePartsDB;Username=postgres;Password=1234;"";
        using var conn = new NpgsqlConnection(connStr);
        conn.Open();
        using var cmd = new NpgsqlCommand("SELECT \"UserId\", \"Email\" FROM \"Users\" WHERE \"Role\" = 'Customer';", conn);
        using var reader = cmd.ExecuteReader();
        while (reader.Read())
        {
            Console.WriteLine($"User: {reader.GetInt32(0)} - {reader.GetString(1)}");
        }
        reader.Close();
        using var cmd2 = new NpgsqlCommand("SELECT \"VehicleId\", \"UserId\", \"Make\", \"ImageUrl\" FROM \"Vehicles\";", conn);
        using var reader2 = cmd2.ExecuteReader();
        while (reader2.Read())
        {
            var imageUrl = reader2.IsDBNull(3) ? "NULL" : reader2.GetString(3);
            Console.WriteLine($"Vehicle: {reader2.GetInt32(0)} - UserId: {reader2.GetInt32(1)} - Make: {reader2.GetString(2)} - Image: {imageUrl}");
        }
    }
}
