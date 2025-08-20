const { v4: uuidv4 } = require("uuid");
const db = require("./db");
const { salesPointMeta } = require("../Metadata/pointMultiplier");
const { regionalMap } = require("../Metadata/regions");
const { DemeritMap } = require("../Metadata/demeritThreshold");
const bcrypt = require("bcrypt");
const { count } = require("./Models/user");
const ShelvingService = require("../Shelving/shelvingModels");
const shelvingModels = require("../Shelving/shelvingModels");
async function seedProductAndStores() {
  try {
    const existingStore = await db.Stores.findOne({
      where: { Name: "SuperSpar Randburg" },
    });
    if (existingStore) {
      console.log("Stores and products already seeded, skipping");
      return;
    }

    const manager = await db.Users.findOne({
      where: { User_Type: "Manager", User_Email: "manager1@manager.com" },
    });

    if (!manager) {
      console.log("No manager found, cannot seed stores");
      return;
    }

    const products = [
      {
        Id: uuidv4(),
        Name: "DOG TREATS BILTONG PORK MANELI 100G",
        Price: 19.9,
        Description: "Delicious pork dog treats",
        CostPerUnit: 9.99,
      },

      {
        Id: uuidv4(),
        Name: "MANELI BEEF BITES 200G",
        Price: 29.99,
        Description: "Beef snacks for pets",
        CostPerUnit: 14.99,
      },

      {
        Id: uuidv4(),
        Name: "CHICKEN CRUNCHY STRIPS 150G",
        Price: 25.49,
        Description: "Crunchy chicken treats",
        CostPerUnit: 12.65,
      },
    ];

    for (let product of products) {
      await db.Products.create(product);
    }
    /*   const Srep = await db.Users.create({
        Id: uuidv4(),
        User_Email: "ndzaza@eg.com",
        User_Pass: hashedPassRep,
        User_Type: "SRep",
        User_FullName: "Ndzalama",
        User_Surname: "Maluleke",
        User_Region: "Gauteng",
        User_Telephone: "1123456789",
      });*/

    const sizes = ["Large", "Medium", "Small"];
    const baseNames = ["Checkers A", "Checkers B", "Checkers C", "Checkers D"];
    const baseUName = ["John", "Jane", "Lebo", "Maneli"];
    const baseSName = ["Doe", "Doe", "Maluleke", "Maluleke"];

    /*, ),  -- High Sales, High Merch
('bb0e8400-e29b-41d4-a716-446655440001', , ),  -- Low Sales, High Merch
('bb0e8400-e29b-41d4-a716-446655440002', , ),  -- High Sales, Low Merch
('bb0e8400-e29b-41d4-a716-446655440003', , )*/

    const scoreMap = {
      Large: [
        { Sales_Score: 95.5 * 3, Merchandise_Score: 92.75 * 1.5 },
        { Sales_Score: 28.3 * 3, Merchandise_Score: 89.2 * 1.5 },
        { Sales_Score: 91.8 * 3, Merchandise_Score: 25.6 * 1.5 },
        { Sales_Score: 22.4 * 3, Merchandise_Score: 18.9 * 1.5 },
      ],

      Medium: [
        { Sales_Score: 95.5 * 2, Merchandise_Score: 92.75 * 1.2 },
        { Sales_Score: 28.3 * 2, Merchandise_Score: 89.2 * 1.2 },
        { Sales_Score: 91.8 * 2, Merchandise_Score: 25.6 * 1.2 },
        { Sales_Score: 22.4 * 2, Merchandise_Score: 18.9 * 1.2 },
      ],

      Small: [
        { Sales_Score: 95.5, Merchandise_Score: 92.75 * 1.1 },
        { Sales_Score: 28.3, Merchandise_Score: 89.2 * 1.1 },
        { Sales_Score: 91.8, Merchandise_Score: 25.6 * 1.1 },
        { Sales_Score: 22.4, Merchandise_Score: 18.9 * 1.1 },
      ],
    };

    let newStore = [];
    const salt = await bcrypt.genSalt(10);
    const hashedPass = await bcrypt.hash("pass123", salt);

    let userCount = 0;

    for (const key of regionalMap.keys()) {
      for (let size of sizes) {
        for (let i = 0; i < 4; i++) {
          let Srep = null;
          if (userCount < 5) {
            Srep = await db.Users.create({
              Id: uuidv4(),
              User_Email: `SalesRep${regionalMap.get(key)}${i}@eg.com`,
              User_Pass: hashedPass,
              User_Type: "SRep",
              User_FullName: `${baseUName[i]} ${regionalMap.get(key)}`,
              User_Surname: `${baseSName[i]}`,
              User_Region: `${regionalMap.get(key)}`,
              User_Telephone: "1123456789",
            });
          }

          const Store = await db.Stores.create({
            Id: uuidv4(),
            Name: `${baseNames[i]} ${size}`,
            Size: size,
            Region: regionalMap.get(key),
            Area: `${size} Area${i + 1}`,
            PostCode: `100${i}`,
            Road: `${size} Street ${i + 1}`,
            AdditionalAddressInfo: "",
            Latitude: 26.18333,
            Longitude: 27.9968,
            Manager_Id: manager.Id,
            SalesRep_Id: Srep?.Id || null,
          });

          if (Srep !== null) {
            const shelving = await db.Shelvings.create({
              Id: uuidv4(),
              Store_Id: Store.Id,
              salesRep_Id: Srep.Id,
              Status: "REVIEWED",
            });

            //Shelving
            let d = shelving.UploadDateTime;
            d.setDate(d.getDate() + 3);

            const randScore = Math.floor(Math.random() * 5) + 1;

            const CSCat = await db.PictureCategories.create({
              id: uuidv4(),
              Type: "Clip-Strip",
              shelf_Id: shelving.Id,
              Score: randScore,
            });
            const PwCat = await db.PictureCategories.create({
              id: uuidv4(),
              Type: "Power-Wing",
              shelf_Id: shelving.Id,
              Score: randScore * 0.97,
            });
            const BnCat = await db.PictureCategories.create({
              id: uuidv4(),
              Type: "Bin",
              shelf_Id: shelving.Id,
              Score: randScore * 0.67,
            });
            const FdCat = await db.PictureCategories.create({
              id: uuidv4(),
              Type: "Full-Drop",
              shelf_Id: shelving.Id,
              Score: randScore * 0.75,
            });
            const IsCat = await db.PictureCategories.create({
              id: uuidv4(),
              Type: "Island",
              shelf_Id: shelving.Id,
              Score: randScore * 0.85,
            });

            const pic1 = await db.Pictures.create({
              id: uuidv4(),
              Path: "..." + uuidv4(),
              Pic_CatID: CSCat.Id,
            });
            const pic2 = await db.Pictures.create({
              id: uuidv4(),

              Path: ">aa>" + uuidv4(),
              Pic_CatID: PwCat.Id,
            });
            const pic3 = await db.Pictures.create({
              id: uuidv4(),
              Type: "Bin",
              Path: ">a" + uuidv4(),
              Pic_CatID: BnCat.Id,
            });
            const pic4 = await db.Pictures.create({
              id: uuidv4(),
              Path: ".f.aa." + uuidv4(),
              Pic_CatID: FdCat.Id,
            });
            const pic5 = await db.Pictures.create({
              id: uuidv4(),
              Path: "...fafafa." + uuidv4(),
              Pic_CatID: IsCat.Id,
            });
            await shelvingModels.getRepPointsByStore(Srep.Id, true);
          }

          const score = scoreMap[size][i];
          await db.Leaderboards.create({
            Store_Id: Store.Id,
            Sales_Score: score.Sales_Score,
            Merchandise_Score: score.Merchandise_Score,
          });
          const randQuant = Math.floor(Math.random() * 5) + 1;
          let dem = 0;

          if (randQuant === 1) {
            dem = 5;
          } else if (randQuant === 2) {
            dem = 9;
          } else if (randQuant === 3) {
            dem = 20;
          }

          const stand = await db.StoreStandings.create({
            Store_Id: Store.Id,
            Standing: DemeritMap.get(dem) || "Good",
          });

          await db.Demerits.create({
            Store_Standing_Id: stand.Id,
            Points: dem || 0,
          });

          newStore.push(Store);
          userCount++;
        }
      }
    }
    await db.SalesData.destroy({ where: {} }); //duplicate issues if you dont keep this in slows resets up even more
    const SeedData = async (p1, p2, p3, store) => {
      const salesData = [];
      let points = 0;
      for (y = 1; y <= 2; y++) {
        for (i = 1; i <= 12; i++) {
          for (c = 1; c <= 2; c++) {
            let year = 2024;
            if (y === 2) {
              year = 2025;
            }

            const randQuant = Math.floor(Math.random() * 10) + 1;

            const RandProduct = Math.floor(Math.random() * 3);
            let SelProd = null;
            if (RandProduct === 0) {
              SelProd = p1;
            }
            if (RandProduct === 1) {
              SelProd = p2;
            }

            if (RandProduct === 2) {
              SelProd = p3;
            }
            const totCost = SelProd.Price * randQuant;
            const totCostPerUnit = SelProd.CostPerUnit * randQuant;

            salesData.push({
              year: year,
              month: i,
              product_quantity: randQuant,
              total_product_cost: totCost,
              total_product_unit_cost: totCostPerUnit,
              Product_Id: SelProd.Id,
              Store_Id: store.Id,
            });

            points +=
              totCost *
              (store.size === "Medium"
                ? salesPointMeta.MEDIUM
                : store.size === "Large"
                ? salesPointMeta.LARGE
                : store.size === "Small"
                ? salesPointMeta.SMALL
                : 1);
          }
        }
      }
      await db.SalesData.bulkCreate(salesData); //speeds up creation so it doesnt take ages to run a single server startup
    };

    await Promise.all(
      newStore.map((store) =>
        SeedData(products[0], products[1], products[2], store)
      )
    );

    console.log("Seeded products and leaderboard entries successfully!");
  } catch (err) {
    console.error("Error seeding test data:", err);
  }
}

module.exports = { seedProductAndStores };
